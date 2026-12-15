import { HttpClient } from '@angular/common/http';
import { Signal, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL, SyncQueue, problemDetail } from './api';
import { Auth } from './auth';
import { I18n } from './i18n';
import { Entity } from './models';

/**
 * A list of items that lives on the server (one REST resource) but is used like a local signal.
 *
 * Optimistic updates: add/patch/remove change the signal immediately, so the UI never waits for the
 * network, then send the request through the shared SyncQueue. If the server rejects it, the list is
 * reloaded from the server (the source of truth) and an error toast is shown.
 *
 * The public API (items / add / patch / remove) is exactly what the localStorage version had, so none
 * of the feature stores needed to change.
 */
export class Collection<T extends Entity> {
  private readonly http = inject(HttpClient);
  private readonly sync = inject(SyncQueue);
  private readonly i18n = inject(I18n);
  private readonly state = signal<T[]>([]);
  private readonly url: string;

  readonly items: Signal<T[]> = this.state.asReadonly();

  constructor(resource: string) {
    this.url = `${API_URL}/${resource}`;
    const auth = inject(Auth);

    // Load when the user signs in, clear when they sign out.
    effect(() => {
      if (auth.isLoggedIn()) untracked(() => void this.load());
      else this.state.set([]);
    });
  }

  add(draft: Omit<T, 'id'>): T {
    const item = { ...draft, id: crypto.randomUUID() } as unknown as T;
    this.state.update(list => [...list, item]);
    void this.write(() => firstValueFrom(this.http.post(this.url, item)));
    return item;
  }

  patch(id: string, changes: Partial<T>): void {
    const current = this.state().find(item => item.id === id);
    if (!current) return;
    const updated: T = { ...current, ...changes };
    this.state.update(list => list.map(item => (item.id === id ? updated : item)));
    void this.write(() => firstValueFrom(this.http.put(`${this.url}/${id}`, updated)));
  }

  remove(id: string): void {
    this.state.update(list => list.filter(item => item.id !== id));
    void this.write(() => firstValueFrom(this.http.delete(`${this.url}/${id}`)));
  }

  private load(): Promise<void> {
    return this.sync
      .run(async () => this.state.set(await firstValueFrom(this.http.get<T[]>(this.url))))
      .catch(() => this.sync.fail(this.i18n.t('Could not reach the server. Is the API running?')));
  }

  private async write(job: () => Promise<unknown>): Promise<void> {
    try {
      await this.sync.run(job);
    } catch (error) {
      const detail = problemDetail(error);
      this.sync.fail(this.i18n.t('Could not save your change.') + (detail ? ` ${detail}` : ''));
      await this.load(); // roll back to what the server really has
    }
  }
}
