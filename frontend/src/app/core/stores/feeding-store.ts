import { Injectable, computed, inject } from '@angular/core';
import { Clock } from '../clock';
import { Collection } from '../collection';
import { FeedingEntry, FeedingPlan, PlanKind } from '../models';
import { documentSignal } from '../document-signal';
import { toMs } from '../time';

const DEFAULT_PLANS: Record<PlanKind, FeedingPlan> = {
  pump: { enabled: false, everyMinutes: 180, from: '06:00', to: '23:00' },
  feed: { enabled: false, everyMinutes: 180, from: '06:00', to: '23:00' },
};

@Injectable({ providedIn: 'root' })
export class FeedingStore {
  private readonly col = new Collection<FeedingEntry>('feeding-entries');
  private readonly clock = inject(Clock);

  readonly plans = documentSignal<Record<PlanKind, FeedingPlan>>('feeding-plans', DEFAULT_PLANS);

  readonly entries = computed(() =>
    [...this.col.items()].sort((a, b) => b.at.localeCompare(a.at)),
  );

  readonly today = computed(() => {
    const dayStart = this.clock.today();
    return this.entries().filter(e => toMs(e.at) >= dayStart);
  });

  readonly pumpedTodayMl = computed(() =>
    this.today()
      .filter(e => e.kind === 'pump')
      .reduce((sum, e) => sum + (e.amountMl ?? 0), 0),
  );

  readonly pumpSessionsToday = computed(() => this.today().filter(e => e.kind === 'pump').length);

  readonly lastPump = computed(() => this.entries().find(e => e.kind === 'pump') ?? null);
  readonly lastFeed = computed(() => this.entries().find(e => e.kind === 'feed') ?? null);

  log(entry: Omit<FeedingEntry, 'id'>): void {
    this.col.add(entry);
  }

  remove(id: string): void {
    this.col.remove(id);
  }

  setPlan(kind: PlanKind, changes: Partial<FeedingPlan>): void {
    this.plans.update(plans => ({ ...plans, [kind]: { ...plans[kind], ...changes } }));
  }
}
