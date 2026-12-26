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
  template: `
    <lh-page-header [title]="'Growth & vitals' | t" [subtitle]="'Weight, height, SpO₂, heart rate and blood pressure over time' | t">
      <button class="btn btn--primary" type="button" (click)="showForm.set(!showForm())">
        {{ (showForm() ? 'Close' : '+ Add measurement') | t }}
      </button>
    </lh-page-header>

    @if (showForm()) {
      <form ngNoForm class="card form" (submit)="save($event)">
        <label class="field">{{ 'When' | t }}
          <input type="datetime-local" [(ngModel)]="form.f.at" />
        </label>
        <label class="field">{{ 'Weight (kg)' | t }}
          <input type="number" step="0.01" min="0" [(ngModel)]="form.f.weightKg" />
        </label>
        <label class="field">{{ 'Height (cm)' | t }}
          <input type="number" step="0.1" min="0" [(ngModel)]="form.f.heightCm" />
        </label>
        <label class="field">{{ 'SpO₂ (%)' | t }}
          <input type="number" min="0" max="100" [(ngModel)]="form.f.spo2" />
        </label>
        <label class="field">{{ 'Heart rate (bpm)' | t }}
          <input type="number" min="0" [(ngModel)]="form.f.heartRate" />
        </label>
        <label class="field">{{ 'BP systolic' | t }}
          <input type="number" min="0" [(ngModel)]="form.f.systolic" />
        </label>
        <label class="field">{{ 'BP diastolic' | t }}
          <input type="number" min="0" [(ngModel)]="form.f.diastolic" />
        </label>
        <label class="field">{{ 'Temperature (°C)' | t }}
          <input type="number" step="0.1" [(ngModel)]="form.f.temperatureC" />
        </label>
        <label class="field field--wide">{{ 'Note' | t }}
          <input [(ngModel)]="form.f.note" [placeholder]="'Optional' | t" />
        </label>
        <button class="btn btn--primary" type="submit" [disabled]="!canSave()">{{ 'Save measurement' | t }}</button>
      </form>
    }

    <div class="stats">
      @for (m of metrics; track m.key) {
        @let s = store.summary(m.key);
        <lh-stat [label]="m.label | t" [value]="s ? (s.value | lhNumber) + ' ' + m.unit : '—'" [hint]="deltaHint(s)" />
      }
    </div>

    <section class="card">
      <div class="tabs" role="tablist">
        @for (m of metrics; track m.key) {
          <button
            class="tab"
            type="button"
            role="tab"
            [class.active]="metric() === m.key"
            [attr.aria-selected]="metric() === m.key"
            (click)="metric.set(m.key)"
          >
            {{ m.label | t }}
          </button>
        }
      </div>
      <lh-line-chart [points]="points()" [unit]="current().unit" [label]="'{metric} trend' | t: { metric: (current().label | t) }" />
    </section>

    <section class="card">
      <h2 class="section-title">{{ 'History' | t }}</h2>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>{{ 'When' | t }}</th><th>{{ 'Weight' | t }}</th><th>{{ 'Height' | t }}</th><th>{{ 'SpO₂' | t }}</th><th>{{ 'HR' | t }}</th><th>{{ 'BP' | t }}</th><th>{{ 'Temp' | t }}</th><th></th>
            </tr>
          </thead>
          <tbody>
            @for (v of history(); track v.id) {
              <tr>
                <td>{{ v.at | lhDate: 'd MMM y, HH:mm' }}</td>
                <td>{{ v.weightKg === null ? '–' : (v.weightKg | lhNumber) }}</td>
                <td>{{ v.heightCm === null ? '–' : (v.heightCm | lhNumber: '1.0-1') }}</td>
                <td>{{ v.spo2 ?? '–' }}</td>
                <td>{{ v.heartRate ?? '–' }}</td>
                <td>{{ v.systolic !== null && v.diastolic !== null ? v.systolic + '/' + v.diastolic : '–' }}</td>
                <td>{{ v.temperatureC === null ? '–' : (v.temperatureC | lhNumber: '1.0-1') }}</td>
                <td><button class="btn btn--ghost" type="button" (click)="store.remove(v.id)" [attr.aria-label]="'Delete measurement' | t">✕</button></td>
              </tr>
            } @empty {
              <tr><td colspan="8" class="muted">{{ 'No measurements yet.' | t }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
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
