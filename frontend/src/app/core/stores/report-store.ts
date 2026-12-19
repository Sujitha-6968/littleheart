import { Injectable, computed } from '@angular/core';
import { Collection } from '../collection';
import { Report } from '../models';

@Injectable({ providedIn: 'root' })
export class ReportStore {
  private readonly col = new Collection<Report>('reports');

  readonly all = computed(() => [...this.col.items()].sort((a, b) => b.date.localeCompare(a.date)));

  add(draft: Omit<Report, 'id'>): void {
    this.col.add(draft);
  }

  remove(id: string): void {
    this.col.remove(id);
  }
}
