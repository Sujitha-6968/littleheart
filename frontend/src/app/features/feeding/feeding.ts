import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Clock } from '../../core/clock';
import { I18n } from '../../core/i18n';
import { formModel } from '../../core/form-model';
import { FeedingEntry } from '../../core/models';
import { ReminderScheduler } from '../../core/reminder-scheduler';
import { FeedingStore } from '../../core/stores/feeding-store';
import { fmtTime, timeAgo, toLocalInput, toMs } from '../../core/time';
import { PageHeader } from '../../shared/page-header';
import { ReminderPermission } from '../../shared/reminder-permission';
import { StatCard } from '../../shared/stat-card';
import { LhDatePipe, TPipe } from '../../shared/i18n-pipes';

type Draft = Omit<FeedingEntry, 'id'>;

@Component({
  selector: 'lh-feeding',
  imports: [FormsModule, LhDatePipe, PageHeader, StatCard, ReminderPermission, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <lh-page-header [title]="'Pump & feeding' | t" [subtitle]="'Log sessions and plan your reminders' | t" />
    <lh-reminder-permission />

    <div class="stats">
      <lh-stat
        [label]="'Pumped today' | t"
        [value]="store.pumpedTodayMl() + ' ml'"
        [hint]="(store.pumpSessionsToday() === 1 ? '1 session' : '{n} sessions') | t: { n: store.pumpSessionsToday() }"
      />
      <lh-stat [label]="'Last pump' | t" [value]="since(store.lastPump())" />
      <lh-stat [label]="'Last feed' | t" [value]="since(store.lastFeed())" />
      <lh-stat [label]="'Next planned' | t" [value]="nextPlanned()" />
    </div>

    <section class="card">
      <h2 class="section-title">{{ 'Log a session' | t }}</h2>
      <form ngNoForm class="form" (submit)="log($event)">
        <label class="field">{{ 'Type' | t }}
          <select [(ngModel)]="form.f.kind">
            <option value="pump">{{ 'Pump' | t }}</option>
            <option value="feed">{{ 'Feed' | t }}</option>
          </select>
        </label>
        <label class="field">{{ 'When' | t }}
          <input type="datetime-local" [(ngModel)]="form.f.at" />
        </label>
        <label class="field">{{ 'Amount (ml)' | t }}
          <input type="number" min="0" [(ngModel)]="form.f.amountMl" />
        </label>
        <label class="field">{{ 'Duration (min)' | t }}
          <input type="number" min="0" [(ngModel)]="form.f.durationMin" />
        </label>
        <label class="field">{{ 'Note' | t }}
          <input [(ngModel)]="form.f.note" [placeholder]="'Optional' | t" />
        </label>
        <button class="btn btn--primary" type="submit">{{ 'Log' | t }}</button>
      </form>
    </section>

    <div class="grid">
      @for (kind of kinds; track kind) {
        @let plan = store.plans()[kind];
        <section class="card">
          <h2 class="section-title">{{ (kind === 'pump' ? 'Pumping plan' : 'Feeding plan') | t }}</h2>
          <label class="toggle">
            <input
              type="checkbox"
              [ngModel]="plan.enabled"
              (ngModelChange)="store.setPlan(kind, { enabled: $event })"
            />
            {{ 'Remind me' | t }}
          </label>
          <div class="form">
            <label class="field">{{ 'Every' | t }}
              <select [ngModel]="plan.everyMinutes" (ngModelChange)="store.setPlan(kind, { everyMinutes: $event })">
                @for (o of intervals; track o.value) {
                  <option [ngValue]="o.value">{{ o.label | t }}</option>
                }
              </select>
            </label>
            <label class="field">{{ 'From' | t }}
              <input type="time" [ngModel]="plan.from" (ngModelChange)="store.setPlan(kind, { from: $event })" />
            </label>
            <label class="field">{{ 'Until' | t }}
              <input type="time" [ngModel]="plan.to" (ngModelChange)="store.setPlan(kind, { to: $event })" />
            </label>
          </div>
        </section>
      }
    </div>

    <h2 class="section-title">{{ 'History' | t }}</h2>
    <ul class="list">
      @for (e of store.entries().slice(0, 30); track e.id) {
        <li class="list__item">
          <span class="ico" aria-hidden="true">{{ e.kind === 'pump' ? '🥛' : '🍼' }}</span>
          <div class="list__main">
            <strong>{{ (e.kind === 'pump' ? 'Pumped' : 'Fed') | t }}{{ e.amountMl ? ' · ' + e.amountMl + ' ml' : '' }}</strong>
            <span class="muted">
              {{ e.durationMin ? e.durationMin + ' min' : '' }}{{ e.note ? ' · ' + e.note : '' }}
            </span>
          </div>
          <time class="muted">{{ e.at | lhDate: 'EEE d MMM, HH:mm' }}</time>
          <button class="btn btn--ghost" type="button" (click)="store.remove(e.id)" [attr.aria-label]="'Delete entry' | t">✕</button>
        </li>
      } @empty {
        <li class="empty">{{ 'No sessions logged yet.' | t }}</li>
      }
    </ul>
  `,
})
export class Feeding {
  protected readonly store = inject(FeedingStore);
  private readonly scheduler = inject(ReminderScheduler);
  private readonly clock = inject(Clock);
  private readonly i18n = inject(I18n);

  protected readonly kinds = ['pump', 'feed'] as const;
  protected readonly intervals = [
    { value: 120, label: '2 hours' },
    { value: 150, label: '2.5 hours' },
    { value: 180, label: '3 hours' },
    { value: 240, label: '4 hours' },
  ];

  protected readonly form = formModel<Draft>(() => ({
    kind: 'pump',
    at: toLocalInput(),
    amountMl: null,
    durationMin: null,
    note: '',
  }));

  protected readonly nextPlanned = computed(() => {
    const next = this.scheduler.upcoming().find(r => r.kind === 'pump' || r.kind === 'feed');
    const t = this.i18n.t;
    return next
      ? `${next.kind === 'pump' ? t('Pump') : t('Feed')} ${fmtTime(next.eventAt, this.i18n.locale())}`
      : t('No plan');
  });

  protected since(entry: FeedingEntry | null): string {
    return entry ? timeAgo(toMs(entry.at), this.clock.now(), this.i18n.t) : '—';
  }

  protected log(event: Event): void {
    event.preventDefault();
    this.store.log(this.form.value());
    this.form.reset();
  }
}
