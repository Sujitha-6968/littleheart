import { Injectable, computed } from '@angular/core';
import { Collection } from '../collection';
import { SeriesPoint, Vital, VitalMetric } from '../models';
import { toMs } from '../time';

@Injectable({ providedIn: 'root' })
export class VitalsStore {
  private readonly col = new Collection<Vital>('vitals');

  /** Oldest first – the order charts need. */
  readonly all = computed(() => [...this.col.items()].sort((a, b) => a.at.localeCompare(b.at)));
  readonly latest = computed(() => this.all().at(-1) ?? null);

  series(metric: VitalMetric): SeriesPoint[] {
    return this.all()
      .filter(v => v[metric] !== null)
      .map(v => ({ x: toMs(v.at), y: v[metric] as number }));
  }

  summary(metric: VitalMetric): { value: number; delta: number | null } | null {
    const points = this.series(metric);
    const last = points.at(-1);
    if (!last) return null;
    const prev = points.at(-2);
    return { value: last.y, delta: prev ? +(last.y - prev.y).toFixed(2) : null };
  }

  add(draft: Omit<Vital, 'id'>): void {
    this.col.add(draft);
  }

  remove(id: string): void {
    this.col.remove(id);
  }
}
