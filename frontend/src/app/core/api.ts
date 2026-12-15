import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export const API_URL = environment.apiUrl;

/** Best human-readable message from a failed HTTP call (the API returns RFC 7807 problem details). */
export function problemDetail(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const detail = (error.error as { detail?: unknown } | null)?.detail;
    if (typeof detail === 'string' && detail) return detail;
  }
  return '';
}

/**
 * Runs every write to the API one after another, in the order the user made them.
 * Without this, "add medication" and "log a dose for it" could race and the second request could
 * reach the server first. It also exposes `error` so the shell can show a toast when a save fails.
 */
@Injectable({ providedIn: 'root' })
export class SyncQueue {
  private tail: Promise<unknown> = Promise.resolve();

  /** Number of requests waiting or running. */
  readonly pending = signal(0);
  /** Last failure message, shown by the shell. Empty when everything is fine. */
  readonly error = signal('');

  run<R>(job: () => Promise<R>): Promise<R> {
    this.pending.update(n => n + 1);
    const result = this.tail.then(() => job());
    // The tail must never stay rejected, or one failure would block every later request.
    this.tail = result.then(
      () => undefined,
      () => undefined,
    ).then(() => this.pending.update(n => n - 1));
    return result;
  }

  fail(message: string): void {
    this.error.set(message);
  }

  clearError(): void {
    this.error.set('');
  }
}
