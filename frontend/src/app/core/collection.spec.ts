import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SyncQueue } from './api';
import { Auth } from './auth';
import { Collection } from './collection';
import { Entity } from './models';

interface Thing extends Entity {
  name: string;
}

/** Lets pending promises (the SyncQueue) settle before the next assertion. */
const settle = () => new Promise<void>(resolve => setTimeout(resolve));

describe('Collection (API backed)', () => {
  let http: HttpTestingController;
  let sync: SyncQueue;
  let things: Collection<Thing>;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Auth, useValue: { isLoggedIn: signal(true) } }, // pretend we are signed in
      ],
    });
    http = TestBed.inject(HttpTestingController);
    sync = TestBed.inject(SyncQueue);
    things = TestBed.runInInjectionContext(() => new Collection<Thing>('things'));

    TestBed.tick(); // runs the effect that starts the initial load
    await settle();
    http.expectOne('/api/things').flush([{ id: 'a', name: 'First' }]);
    await settle();
  });

  afterEach(() => http.verify());

  it('loads the list from the API once the user is signed in', () => {
    expect(things.items().map(t => t.name)).toEqual(['First']);
  });

  it('shows an added item immediately and POSTs it afterwards', async () => {
    const created = things.add({ name: 'Second' });
    expect(things.items().length).toBe(2); // optimistic: no waiting for the network

    await settle();
    const request = http.expectOne('/api/things');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(created);
    request.flush(null);
  });

  it('PUTs the merged item when patched', async () => {
    things.patch('a', { name: 'Renamed' });
    expect(things.items()[0].name).toBe('Renamed');

    await settle();
    const request = http.expectOne('/api/things/a');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ id: 'a', name: 'Renamed' });
    request.flush(null);
  });

  it('DELETEs the item when removed', async () => {
    things.remove('a');
    expect(things.items()).toEqual([]);

    await settle();
    const request = http.expectOne('/api/things/a');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });

  it('rolls back to the server state and reports the problem when a save is rejected', async () => {
    things.add({ name: 'Rejected' });
    await settle();
    http.expectOne('/api/things').flush({ detail: 'Nope.' }, { status: 400, statusText: 'Bad Request' });
    await settle();

    // The collection re-fetches the list because the server is the source of truth.
    http.expectOne('/api/things').flush([{ id: 'a', name: 'First' }]);
    await settle();

    expect(things.items().map(t => t.name)).toEqual(['First']);
    expect(sync.error()).toContain('Nope.');
  });

  it('keeps writes in the order the user made them', async () => {
    things.add({ name: 'One' });
    things.remove('a');
    await settle();

    const first = http.expectOne('/api/things');
    expect(first.request.method).toBe('POST');
    http.expectNone('/api/things/a'); // the DELETE must wait for the POST to finish

    first.flush(null);
    await settle();
    http.expectOne('/api/things/a').flush(null);
  });
});
