import { Injectable, computed, inject } from '@angular/core';
import { Clock } from '../clock';
import { Collection } from '../collection';
import { Appointment } from '../models';
import { HOUR, toMs } from '../time';

@Injectable({ providedIn: 'root' })
export class AppointmentStore {
  private readonly col = new Collection<Appointment>('appointments');
  private readonly clock = inject(Clock);

  readonly all = computed(() =>
    [...this.col.items()].sort((a, b) => a.dateTime.localeCompare(b.dateTime)),
  );

  /** Not done and not older than an hour – keeps a just-started visit visible. */
  readonly upcoming = computed(() => {
    const cutoff = this.clock.now() - HOUR;
    return this.all().filter(a => !a.done && toMs(a.dateTime) >= cutoff);
  });

  readonly past = computed(() => {
    const upcoming = new Set(this.upcoming().map(a => a.id));
    return this.all()
      .filter(a => !upcoming.has(a.id))
      .reverse();
  });

  readonly next = computed(() => this.upcoming()[0] ?? null);

  add(draft: Omit<Appointment, 'id'>): void {
    this.col.add(draft);
  }

  toggleDone(id: string): void {
    const current = this.col.items().find(a => a.id === id);
    if (current) this.col.patch(id, { done: !current.done });
  }

  remove(id: string): void {
    this.col.remove(id);
  }
}
