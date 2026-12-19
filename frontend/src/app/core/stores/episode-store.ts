import { Injectable, computed, inject } from '@angular/core';
import { Clock } from '../clock';
import { Collection } from '../collection';
import { Episode, EpisodeType } from '../models';
import { DAY, addDays, toLocalInput, toMs } from '../time';

@Injectable({ providedIn: 'root' })
export class EpisodeStore {
  private readonly col = new Collection<Episode>('episodes');
  private readonly clock = inject(Clock);

  readonly all = computed(() =>
    [...this.col.items()].sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
  );

  readonly last7Days = computed(() => {
    const cutoff = this.clock.now() - 7 * DAY;
    return this.all().filter(e => toMs(e.startedAt) >= cutoff);
  });

  readonly last7Count = computed(() => this.last7Days().length);
  readonly severeLast7 = computed(() => this.last7Days().filter(e => e.severity === 'severe').length);

  /** Episode counts for the last 14 days, oldest first – feeds the mini bar chart. */
  readonly perDay = computed(() => {
    const today = this.clock.today();
    const items = this.all();
    return Array.from({ length: 14 }, (_, i) => {
      const start = addDays(today, i - 13);
      const end = addDays(start, 1);
      const count = items.filter(e => {
        const t = toMs(e.startedAt);
        return t >= start && t < end;
      }).length;
      return { start, count };
    });
  });

  add(draft: Omit<Episode, 'id'>): void {
    this.col.add(draft);
  }

  /** One-tap logging: timestamp now, mild severity – details can be edited afterwards. */
  quickLog(type: EpisodeType): void {
    this.add({
      type,
      startedAt: toLocalInput(),
      severity: 'mild',
      spo2: null,
      note: '',
      resolved: false,
    });
  }

  patch(id: string, changes: Partial<Episode>): void {
    this.col.patch(id, changes);
  }

  remove(id: string): void {
    this.col.remove(id);
  }
}
