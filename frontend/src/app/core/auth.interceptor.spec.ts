import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Auth } from './auth';
import { authInterceptor } from './auth.interceptor';

const session = {
  token: 'abc',
  expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  user: { id: '1', email: 'mia@example.test', displayName: 'Sam' },
};

describe('Auth + authInterceptor', () => {
  let auth: Auth;
  let http: HttpClient;
  let mock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
    });
    auth = TestBed.inject(Auth);
    http = TestBed.inject(HttpClient);
    mock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => mock.verify());

  async function signIn(): Promise<void> {
    const login = auth.login('mia@example.test', 'Password123!');
    mock.expectOne('/api/auth/login').flush(session);
    await login;
  }

  it('is signed out until login succeeds', async () => {
    expect(auth.isLoggedIn()).toBeFalse();
    await signIn();
    expect(auth.isLoggedIn()).toBeTrue();
    expect(auth.user()?.displayName).toBe('Sam');
  });

  it('adds the bearer token to API calls', async () => {
    await signIn();
    http.get('/api/appointments').subscribe();
    const request = mock.expectOne('/api/appointments');
    expect(request.request.headers.get('Authorization')).toBe('Bearer abc');
    request.flush([]);
  });

  it('does not attach the token to other hosts', async () => {
    await signIn();
    http.get('https://example.test/data').subscribe();
    const request = mock.expectOne('https://example.test/data');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({});
  });

  it('signs the user out when the server rejects the token', async () => {
    await signIn();
    http.get('/api/appointments').subscribe({ error: () => undefined });
    mock.expectOne('/api/appointments').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('ignores an expired token', () => {
    localStorage.setItem('littleheart:session', JSON.stringify({ ...session, expiresAt: '2000-01-01T00:00:00Z' }));
    const fresh = TestBed.runInInjectionContext(() => new Auth());
    expect(fresh.isLoggedIn()).toBeFalse();
  });
});
