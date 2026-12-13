import { WritableSignal, computed, signal } from '@angular/core';

export type FormFields<T> = { [K in keyof T]: WritableSignal<T[K]> };

/**
 * Turns a plain object into one writable signal per field, so templates can
 * two-way bind straight onto signals:
 *
 *   form = formModel(() => ({ title: '', minutes: 15 }));
 *   <input [(ngModel)]="form.f.title" />
 *   form.value()   // computed snapshot: { title, minutes }
 *   form.reset()
 */
export function formModel<T extends object>(initial: () => T) {
  const keys = Object.keys(initial()) as (keyof T)[];
  const fields = {} as Record<keyof T, WritableSignal<unknown>>;
  for (const key of keys) fields[key] = signal<unknown>(initial()[key]);

  const value = computed(() => {
    const out = {} as T;
    for (const key of keys) out[key] = fields[key]() as T[keyof T];
    return out;
  });

  const reset = (next: T = initial()): void => {
    for (const key of keys) fields[key].set(next[key]);
  };

  return { f: fields as unknown as FormFields<T>, value, reset };
}
