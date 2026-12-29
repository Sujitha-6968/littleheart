import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Clock } from '../../core/clock';
import { DemoData } from '../../core/demo-data';
import { I18n } from '../../core/i18n';
import { ReminderKind, ReminderScheduler } from '../../core/reminder-scheduler';
import { AppointmentStore } from '../../core/stores/appointment-store';
import { BabyStore } from '../../core/stores/baby-store';
import { EpisodeStore } from '../../core/stores/episode-store';
import { FeedingStore } from '../../core/stores/feeding-store';
import { MedicationStore } from '../../core/stores/medication-store';
import { QuestionStore } from '../../core/stores/question-store';
import { VitalsStore } from '../../core/stores/vitals-store';
import { timeUntil } from '../../core/time';
import { LineChart } from '../../shared/line-chart';
import { StatCard } from '../../shared/stat-card';
import { LhDatePipe, TPipe } from '../../shared/i18n-pipes';

const ICONS: Record<ReminderKind, string> = {
  appointment: '🗓️',
  pump: '🥛',
  feed: '🍼',
  medication: '💊',
};

/**
 * The dashboard owns no data. It only composes signals from the feature stores
 * into a glanceable summary.
 */
@Component({
  selector: 'lh-dashboard',
  imports: [RouterLink, LhDatePipe, StatCard, LineChart, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  protected readonly baby = inject(BabyStore);
  protected readonly demo = inject(DemoData);
  protected readonly feeding = inject(FeedingStore);
  protected readonly meds = inject(MedicationStore);
  protected readonly questions = inject(QuestionStore);
  protected readonly episodes = inject(EpisodeStore);
  private readonly appointments = inject(AppointmentStore);
  private readonly vitals = inject(VitalsStore);
  private readonly scheduler = inject(ReminderScheduler);
  private readonly clock = inject(Clock);
  private readonly i18n = inject(I18n);

  protected readonly greeting = computed(() => {
    const hour = new Date(this.clock.now()).getHours();
    const t = this.i18n.t;
    return hour < 12 ? t('Good morning') : hour < 18 ? t('Good afternoon') : t('Good evening');
  });

  protected readonly isEmpty = computed(
    () =>
      this.appointments.all().length + this.vitals.all().length + this.meds.all().length === 0,
  );

  protected readonly nextAppointment = computed(() => {
    const next = this.appointments.next();
    return next
      ? new Date(next.dateTime).toLocaleString(this.i18n.locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      : '—';
  });

  protected readonly nextAppointmentHint = computed(() => {
    const next = this.appointments.next();
    if (!next) return this.i18n.t('nothing booked');
    const day = new Date(next.dateTime).toLocaleDateString(this.i18n.locale(), { day: 'numeric', month: 'short' });
    return `${next.title} · ${day}`;
  });

  protected readonly sessionsHint = computed(() => {
    const n = this.feeding.pumpSessionsToday();
    return n === 1 ? this.i18n.t('1 session') : this.i18n.t('{n} sessions', { n });
  });

  protected readonly topQuestions = computed(() => this.questions.open().slice(0, 3));

  protected readonly latestSpo2 = computed(() => {
    const summary = this.vitals.summary('spo2');
    return summary ? `${summary.value} %` : '—';
  });

  protected readonly latestSpo2Hint = computed(() => {
    const summary = this.vitals.summary('spo2');
    if (summary?.delta == null) return '';
    if (summary.delta === 0) return this.i18n.t('unchanged');
    return this.i18n.t('{d} since last', { d: `${summary.delta > 0 ? '+' : ''}${summary.delta}` });
  });

  protected readonly nextUp = computed(() => this.scheduler.upcoming().slice(0, 5));
  protected readonly weightPoints = computed(() => this.vitals.series('weightKg'));

  protected icon(kind: ReminderKind): string {
    return ICONS[kind];
  }

  protected until(ms: number): string {
    return timeUntil(ms, this.clock.now(), this.i18n.t);
  }
}
