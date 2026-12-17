import { Injectable, computed } from '@angular/core';
import { Collection } from '../collection';
import { Contact } from '../models';

@Injectable({ providedIn: 'root' })
export class CareTeamStore {
  private readonly col = new Collection<Contact>('care-team');

  readonly all = computed(() =>
    [...this.col.items()].sort((a, b) => Number(b.primary) - Number(a.primary) || a.name.localeCompare(b.name)),
  );
  readonly primary = computed(() => this.col.items().find(c => c.primary) ?? null);

  add(draft: Omit<Contact, 'id'>): void {
    this.col.add(draft);
  }

  togglePrimary(id: string): void {
    const current = this.col.items().find(c => c.id === id);
    if (current) this.col.patch(id, { primary: !current.primary });
  }

  remove(id: string): void {
    this.col.remove(id);
  }
}
