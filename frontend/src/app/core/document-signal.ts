import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { WritableSignal, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL, SyncQueue } from './api';
import { Auth } from './auth';
import { I18n } from './i18n';

/**
 * A WritableSignal for a single per-user settings object (baby profile, feeding plans, emergency
 * card), stored on the server as one JSON document. Same usage as the old persistedSignal:
 * `.set()`, `.update()` and reading it as a function all work.
 *
 * Writes are debounced, so typing into a text box sends one request after a short pause instead of
 * one per keystroke.
 */
export function documentSignal<T extends object>(key: string, initial: T, debounceMs = 400): WritableSignal<T> {
  const http = inject(HttpClient);
  const sync = inject(SyncQueue);
  const auth = inject(Auth);
  const i18n = inject(I18n);
  const url = `${API_URL}/documents/${key}`;

  const state = signal<T>(initial);
  const setLocal = state.set.bind(state);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let unsaved = false;

  const save = (value: T): void => {
    setLocal(value);
    unsaved = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      unsaved = false;
      sync
        .run(() => firstValueFrom(http.put(url, state())))
        .catch(() => sync.fail(i18n.t('Could not save your change.')));
    }, debounceMs);
  };

  state.set = save;
  state.update = updater => save(updater(state()));

  effect(() => {
    if (!auth.isLoggedIn()) {
      setLocal(initial);
      return;
    }
    untracked(() =>
      sync
        .run(async () => {
          try {
            const doc = await firstValueFrom(http.get<Partial<T>>(url));
            if (!unsaved) setLocal({ ...initial, ...doc }); // never overwrite something the user just typed
          } catch (error) {
            if (!(error instanceof HttpErrorResponse && error.status === 404)) throw error; // 404 = nothing saved yet
          }
        })
        .catch(() => sync.fail(i18n.t('Could not reach the server. Is the API running?'))),
    );
  });

  return state;
}
