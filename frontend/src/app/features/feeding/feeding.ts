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
  templateUrl: './feeding.html',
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
