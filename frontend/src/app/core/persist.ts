import { WritableSignal, effect, signal } from '@angular/core';

const PREFIX = 'littleheart:';

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable (private mode) – the app keeps working in memory */
  }
}

/**
 * A writable signal that loads from and saves to localStorage.
 * Now used only for per-device preferences (language) and the sign-in session; everything the
 * user owns lives on the server (see Collection and documentSignal).
 * Must be created in an injection context because it registers an effect for the write-through.
 */
export function persistedSignal<T>(key: string, initial: T): WritableSignal<T> {
  const state = signal<T>(readStorage(key, initial));
  effect(() => writeStorage(key, state()));
  return state;
}
