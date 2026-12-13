import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { startOfDay } from './time';

/**
 * One shared, signal-based clock. Anything that depends on "now" (countdowns,
 * overdue doses, reminders) reads these signals and updates itself – no timers
 * scattered across components.
 */
@Injectable({ providedIn: 'root' })
export class Clock {
  private readonly tick = signal(Date.now());

  readonly now = this.tick.asReadonly();
  /** Midnight of the current day. Only changes once a day, so dependents stay cheap. */
  readonly today = computed(() => startOfDay(this.tick()));

  constructor() {
    const id = setInterval(() => this.tick.set(Date.now()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}
