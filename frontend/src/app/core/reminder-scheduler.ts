import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Clock } from './clock';
import { I18n } from './i18n';
import { PlanKind, Medication } from './models';
import { AppointmentStore } from './stores/appointment-store';
import { FeedingStore } from './stores/feeding-store';
import { MedicationStore } from './stores/medication-store';
import { MINUTE, addDays, atTime, fmtTime, toDateInput, toMs } from './time';

export type ReminderKind = 'appointment' | 'medication' | PlanKind;

export interface Reminder {
  id: string;
  kind: ReminderKind;
  /** When the reminder fires. */
  at: number;
  /** When the thing itself happens (appointment start, dose time, feed time). */
  eventAt: number;
  title: string;
  body: string;
}

type Permission = NotificationPermission | 'unsupported';

const FIRE_WINDOW = 10 * MINUTE;

/**
 * Derives every reminder for the next ~48 h from the stores (appointments,
 * pump/feed plans, medication) and fires them when the shared clock passes
 * their time. Everything is computed() + one effect() – no manual timers.
 *
 * Limitation worth stating in the README: browser notifications only fire while
 * the app is open. Background delivery needs a service worker + push backend.
 */
@Injectable({ providedIn: 'root' })
export class ReminderScheduler {
  private readonly clock = inject(Clock);
  private readonly appointments = inject(AppointmentStore);
  private readonly feeding = inject(FeedingStore);
  private readonly medication = inject(MedicationStore);
  private readonly i18n = inject(I18n);
  private readonly fired = new Set<string>();

  readonly permission = signal<Permission>(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );
  /** In-app toasts – always shown, even when browser notifications are blocked. */
  readonly toasts = signal<Reminder[]>([]);

  readonly reminders = computed<Reminder[]>(() => [
    ...this.fromAppointments(),
    ...this.fromPlans(),
    ...this.fromMedication(),
  ]);

  /** Upcoming events for the dashboard "Next up" list. */
  readonly upcoming = computed(() => {
    const now = this.clock.now();
    return this.reminders()
      .filter(r => r.eventAt >= now)
      .sort((a, b) => a.eventAt - b.eventAt);
  });

  constructor() {
    effect(() => {
      const now = this.clock.now();
      for (const reminder of this.reminders()) {
        const due = reminder.at <= now && reminder.at > now - FIRE_WINDOW;
        if (due && !this.fired.has(reminder.id)) {
          this.fired.add(reminder.id);
          untracked(() => this.notify(reminder));
        }
      }
    });
  }

  async requestPermission(): Promise<void> {
    if (typeof Notification === 'undefined') return;
    this.permission.set(await Notification.requestPermission());
  }

  dismiss(id: string): void {
    this.toasts.update(list => list.filter(r => r.id !== id));
  }

  private notify(reminder: Reminder): void {
    this.toasts.update(list => [...list, reminder]);
    if (this.permission() !== 'granted') return;
    try {
      new Notification(reminder.title, { body: reminder.body, tag: reminder.id, icon: 'favicon.svg' });
    } catch {
      /* some mobile browsers only allow notifications via a service worker */
    }
  }

  private fromAppointments(): Reminder[] {
    return this.appointments.upcoming().map(a => {
      const eventAt = toMs(a.dateTime);
      return {
        id: `appointment:${a.id}:${a.remindMinutesBefore}`,
        kind: 'appointment' as const,
        at: eventAt - a.remindMinutesBefore * MINUTE,
        eventAt,
        title: a.title,
        body: `${a.provider ? this.i18n.t('with {name}', { name: a.provider }) + ' · ' : ''}${fmtTime(eventAt, this.i18n.locale())}${a.location ? ' · ' + a.location : ''}`,
      };
    });
  }

  private fromPlans(): Reminder[] {
    const plans = this.feeding.plans();
    const today = this.clock.today();
    const out: Reminder[] = [];

    for (const kind of ['pump', 'feed'] as const) {
      const plan = plans[kind];
      if (!plan.enabled) continue;
      const step = Math.max(15, plan.everyMinutes) * MINUTE;

      for (const day of [today, addDays(today, 1)]) {
        const end = atTime(day, plan.to);
        for (let at = atTime(day, plan.from); at <= end; at += step) {
          out.push({
            id: `${kind}:${at}`,
            kind,
            at,
            eventAt: at,
            title: kind === 'pump' ? this.i18n.t('Time to pump') : this.i18n.t('Feeding time'),
            body: this.i18n.t('Planned every {interval}', { interval: this.interval(plan.everyMinutes) }),
          });
        }
      }
    }
    return out;
  }

  private fromMedication(): Reminder[] {
    const out: Reminder[] = [];

    // Today: only doses that have not been handled yet.
    for (const dose of this.medication.todayDoses()) {
      if (dose.state === 'given' || dose.state === 'skipped') continue;
      out.push(this.doseReminder(dose.med, dose.slot));
    }

    // Tomorrow: every dose of medication that is still running tomorrow.
    const tomorrow = addDays(this.clock.today(), 1);
    const tomorrowDate = toDateInput(new Date(tomorrow));
    for (const med of this.medication.active()) {
      if (med.endDate && med.endDate < tomorrowDate) continue;
      for (const time of med.times) out.push(this.doseReminder(med, atTime(tomorrow, time)));
    }
    return out;
  }

  private doseReminder(med: Medication, slot: number): Reminder {
    return {
      id: `medication:${med.id}:${slot}`,
      kind: 'medication',
      at: slot,
      eventAt: slot,
      title: `${med.name}${med.dose ? ' · ' + med.dose : ''}`,
      body: this.i18n.t('Medication due'),
    };
  }

  private interval(minutes: number): string {
    return minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`;
  }
}
