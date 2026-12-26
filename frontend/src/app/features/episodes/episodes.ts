import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EpisodeType } from '../../core/models';
import { EPISODE_LABELS } from '../../core/labels';
import { EpisodeStore } from '../../core/stores/episode-store';
import { PageHeader } from '../../shared/page-header';
import { StatCard } from '../../shared/stat-card';
import { LhDatePipe, TPipe } from '../../shared/i18n-pipes';

const TYPES: { type: EpisodeType; label: string; icon: string }[] = [
  { type: 'cyanosis', label: EPISODE_LABELS.cyanosis, icon: '🔵' },
  { type: 'feeding-refusal', label: EPISODE_LABELS['feeding-refusal'], icon: '🍼' },
  { type: 'breathlessness', label: EPISODE_LABELS.breathlessness, icon: '💨' },
  { type: 'lethargy', label: EPISODE_LABELS.lethargy, icon: '😴' },
  { type: 'other', label: EPISODE_LABELS.other, icon: '📝' },
];

@Component({
  selector: 'lh-episodes',
  imports: [FormsModule, LhDatePipe, PageHeader, StatCard, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <lh-page-header
      [title]="'Symptom log' | t"
      [subtitle]="'One tap to record an episode now, add the details when things are calm' | t"
    />

    <section class="card">
      <h2 class="section-title">{{ 'Log an episode now' | t }}</h2>
      <div class="actions">
        @for (ty of types; track ty.type) {
          <button class="btn btn--xl" type="button" (click)="store.quickLog(ty.type)">
            <span aria-hidden="true">{{ ty.icon }}</span> {{ ty.label | t }}
          </button>
        }
      </div>
    </section>

    <div class="stats">
      <lh-stat [label]="'Last 7 days' | t" [value]="store.last7Count()" />
      <lh-stat
        [label]="'Severe · 7 days' | t"
        [value]="store.severeLast7()"
        [tone]="store.severeLast7() ? 'alert' : 'good'"
      />
      <lh-stat [label]="'Unresolved' | t" [value]="unresolved()" [tone]="unresolved() ? 'warn' : 'good'" />
    </div>

    <section class="card">
      <h2 class="section-title">{{ 'Last 14 days' | t }}</h2>
      <div class="bars" role="img" [attr.aria-label]="'Episodes per day over the last 14 days' | t">
        @for (d of store.perDay(); track d.start) {
          <div class="bar" [title]="(d.start | lhDate: 'd MMM') + ': ' + d.count">
            <span class="bar__fill" [style.height.%]="barHeight(d.count)"></span>
            <span class="bar__label">{{ d.start | lhDate: 'd' }}</span>
          </div>
        }
      </div>
    </section>

    <ul class="list">
      @for (e of store.all(); track e.id) {
        <li class="list__item" [class.is-done]="e.resolved">
          <div class="list__main">
            <strong>{{ label(e.type) | t }}</strong>
            <span class="muted">{{ e.startedAt | lhDate: 'EEE d MMM, HH:mm' }}</span>
          </div>
          <select
            style="width: auto"
            [ngModel]="e.severity"
            (ngModelChange)="store.patch(e.id, { severity: $event })"
            [attr.aria-label]="'Severity' | t"
          >
            <option value="mild">{{ 'Mild' | t }}</option>
            <option value="moderate">{{ 'Moderate' | t }}</option>
            <option value="severe">{{ 'Severe' | t }}</option>
          </select>
          <input
            style="width: 90px"
            type="number"
            [placeholder]="'SpO₂' | t"
            [ngModel]="e.spo2"
            (ngModelChange)="store.patch(e.id, { spo2: $event })"
            [attr.aria-label]="'SpO₂ during the episode' | t"
          />
          <label class="toggle" style="margin: 0">
            <input
              type="checkbox"
              [ngModel]="e.resolved"
              (ngModelChange)="store.patch(e.id, { resolved: $event })"
            />
            {{ 'Resolved' | t }}
          </label>
          <button class="btn btn--ghost" type="button" (click)="store.remove(e.id)" [attr.aria-label]="'Delete episode' | t">✕</button>
          <input
            class="list__extra"
            [placeholder]="'What happened, what helped…' | t"
            [ngModel]="e.note"
            (ngModelChange)="store.patch(e.id, { note: $event })"
          />
        </li>
      } @empty {
        <li class="empty">{{ 'No episodes logged. That is good news.' | t }}</li>
      }
    </ul>
  `,
  styles: `
    .bars {
      display: flex;
      align-items: flex-end;
      gap: 6px;
      height: 110px;
    }
    .bar {
      flex: 1;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: center;
      gap: 4px;
    }
    .bar__fill {
      width: 100%;
      min-height: 3px;
      border-radius: 6px 6px 2px 2px;
      background: var(--primary);
      opacity: 0.85;
    }
    .bar__label {
      font-size: 0.65rem;
      color: var(--muted);
    }
  `,
})
export class Episodes {
  protected readonly store = inject(EpisodeStore);
  protected readonly types = TYPES;

  protected readonly unresolved = computed(() => this.store.all().filter(e => !e.resolved).length);
  private readonly maxPerDay = computed(() => Math.max(1, ...this.store.perDay().map(d => d.count)));

  protected barHeight(count: number): number {
    return count === 0 ? 3 : (count / this.maxPerDay()) * 80;
  }

  protected label(type: EpisodeType): string {
    return TYPES.find(t => t.type === type)?.label ?? type;
  }
}
