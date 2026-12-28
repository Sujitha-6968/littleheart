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
  templateUrl: './episodes.html',
  styleUrl: './episodes.scss',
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
