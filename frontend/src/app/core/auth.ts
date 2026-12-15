import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';
import { I18n } from './i18n';
import { persistedSignal } from './persist';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

interface Session {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

/**
 * Session handling. The JWT lives in localStorage so a refresh keeps you signed in.
 * Trade-off worth knowing: localStorage is readable by any script on the page (XSS), whereas an
 * HttpOnly cookie is not. A production setup would use a cookie plus CSRF protection.
 */
@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);
  private readonly session = persistedSignal<Session | null>('session', null);

  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => {
    const s = this.session();
    return s && new Date(s.expiresAt).getTime() > Date.now() ? s.token : null;
  });
  readonly isLoggedIn = computed(() => this.token() !== null);

  async login(email: string, password: string): Promise<void> {
    this.session.set(await firstValueFrom(this.http.post<Session>(`${API_URL}/auth/login`, { email, password })));
  }

  async register(email: string, password: string, displayName: string): Promise<void> {
    this.session.set(
      await firstValueFrom(this.http.post<Session>(`${API_URL}/auth/register`, { email, password, displayName })),
    );
  }

  logout(): void {
    this.session.set(null);
    void this.router.navigateByUrl('/login');
  }

  /** Turns an HTTP failure into a short, translated message for the login form. */
  describe(error: unknown): string {
    const t = this.i18n.t;
    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 0:
          return t('Could not reach the server. Is the API running?');
        case 400:
          return t('Please check your details.');
        case 401:
          return t('Wrong email or password.');
        case 409:
          return t('An account with this email already exists.');
        case 429:
          return t('Too many attempts. Please wait a minute.');
      }
    }
    return t('Something went wrong. Please try again.');
  }
}
