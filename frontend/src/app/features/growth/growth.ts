import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formModel } from '../../core/form-model';
import { I18n } from '../../core/i18n';
import { Vital, VitalMetric } from '../../core/models';
import { VitalsStore } from '../../core/stores/vitals-store';
import { toLocalInput } from '../../core/time';
import { LineChart } from '../../shared/line-chart';
import { PageHeader } from '../../shared/page-header';
import { StatCard } from '../../shared/stat-card';
import { LhDatePipe, LhNumberPipe, TPipe } from '../../shared/i18n-pipes';

type Draft = Omit<Vital, 'id'>;

const METRICS: { key: VitalMetric; label: string; unit: string }[] = [
  { key: 'weightKg', label: 'Weight', unit: 'kg' },
  { key: 'heightCm', label: 'Height', unit: 'cm' },
  { key: 'spo2', label: 'SpO₂', unit: '%' },
  { key: 'heartRate', label: 'Heart rate', unit: 'bpm' },
];

@Component({
  selector: 'lh-growth',
  imports: [FormsModule, LhDatePipe, LhNumberPipe, PageHeader, StatCard, LineChart, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './growth.html',
})
export class Growth {
  protected readonly store = inject(VitalsStore);
  private readonly i18n = inject(I18n);

  protected readonly metrics = METRICS;
  protected readonly metric = signal<VitalMetric>('weightKg');
  protected readonly showForm = signal(false);

  protected readonly current = computed(() => METRICS.find(m => m.key === this.metric()) ?? METRICS[0]);
  protected readonly points = computed(() => this.store.series(this.metric()));
  protected readonly history = computed(() => [...this.store.all()].reverse());

  protected readonly form = formModel<Draft>(() => ({
    at: toLocalInput(),
    weightKg: null,
    heightCm: null,
    spo2: null,
    heartRate: null,
    systolic: null,
    diastolic: null,
    temperatureC: null,
    note: '',
  }));

  protected readonly canSave = computed(() => {
    const v = this.form.value();
    return !!v.at && [v.weightKg, v.heightCm, v.spo2, v.heartRate, v.systolic, v.temperatureC].some(x => x !== null);
  });

  protected deltaHint(summary: { value: number; delta: number | null } | null): string {
    if (!summary || summary.delta === null) return '';
    if (summary.delta === 0) return this.i18n.t('unchanged');
    const d = `${summary.delta > 0 ? '+' : ''}${this.i18n.num(summary.delta)}`;
    return this.i18n.t('{d} since last', { d });
  }

  protected save(event: Event): void {
    event.preventDefault();
    if (!this.canSave()) return;
    this.store.add(this.form.value());
    this.form.reset();
    this.showForm.set(false);
  }
}
