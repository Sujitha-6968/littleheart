import { Injectable, computed } from '@angular/core';
import { Collection } from '../collection';
import { Milestone } from '../models';

@Injectable({ providedIn: 'root' })
export class MilestoneStore {
  private readonly col = new Collection<Milestone>('milestones');

  readonly timeline = computed(() => [...this.col.items()].sort((a, b) => b.date.localeCompare(a.date)));

  add(draft: Omit<Milestone, 'id'>): void {
    this.col.add(draft);
  }

  remove(id: string): void {
    this.col.remove(id);
  }
}
