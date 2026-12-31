# LittleHeart: Angular frontend

Angular 20 app: zoneless change detection, signals everywhere, standalone components, the new control flow (`@if`, `@for`, `@let`, `@switch`) and lazy-loaded routes. No UI library, no chart library, no state library.

It talks to the ASP.NET Core API in `../backend` (see the root README for how to run everything).

```bash
npm install
npm start # http://localhost:4200, proxies /api to http://localhost:5080
npm run build # production build in dist/
npm test -- --watch=false --browsers=ChromeHeadless
npm run i18n:check # every UI string has a German translation
```

## Structure

```
src/app/
  app.ts / app.html / app.scss   shell: sidebar (bottom tab bar on mobile), language switch, toasts
  app.config.ts                  zoneless, router, HttpClient + auth interceptor
  app.routes.ts                  lazy loadComponent per feature, authGuard / guestGuard
  core/
    models.ts                    domain interfaces (match the API's JSON)
    api.ts                       API_URL, SyncQueue (ordered writes), problem-details helper
    auth.ts, auth.guard.ts,
    auth.interceptor.ts          JWT session, route guards, bearer header + 401 handling
    collection.ts                REST-backed signal collection: optimistic add/patch/remove, rollback on error
    document-signal.ts           signal for a per-user JSON document (debounced PUT)
    persist.ts                   persistedSignal(): localStorage (session token, language)
    form-model.ts                formModel(): one writable signal per field → [(ngModel)]="form.f.x"
    clock.ts                     shared "now" signal (30 s tick) + today()
    reminder-scheduler.ts        derives reminders from stores, fires them via effect()
    i18n.ts, translations.ts     runtime English/German, English text is the key
    print-service.ts,
    visit-summary.ts             printable summary → "Save as PDF"
    stores/                      one store per feature: Collection + computed() derivations
  shared/                        page-header, stat-card, line-chart (SVG), i18n pipes, reminder-permission
  features/                      auth (login), dashboard, appointments, feeding, medication, questions,
                                 growth, episodes, reports, care-team, milestones, emergency, settings
```

## Concepts worth talking about

- **Signals as the state model.** Stores expose `computed()` read models; mutation methods are the only way to change state.
- **Zoneless + OnPush.** `provideZonelessChangeDetection()`, no zone.js. Components update because signals change.
- **API-backed `Collection<T>` with the old public API.** `items / add / patch / remove` did not change when the backend arrived, so no feature store had to change. Updates are optimistic; a failed save reloads the list from the server and shows a toast.
- **`SyncQueue`.** Writes run strictly in the order the user made them ("add medication", then "log a dose for it" can never race). One failure never blocks the queue.
- **Functional interceptor and guards.** `authInterceptor` adds the bearer token only to API calls and signs out on an expired token; `authGuard` / `guestGuard` protect routes.
- **One shared clock signal** drives countdowns, overdue doses and reminders instead of timers per component.
- **`effect()` used sparingly and on purpose:** loading data after sign-in, firing reminders, keeping `<html lang>` in sync.
- **Runtime i18n.** `I18n.t()` plus impure `t`, `lhDate`, `lhNumber` pipes react to the language signal; dates and decimals follow the locale (`0,5 ml`, `22. Sept.`). `npm run i18n:check` fails the build when a string has no German entry.
- **Accessible, responsive, dark-mode aware** via design tokens in `styles.scss`.

## Known limitations

- The JWT is kept in `localStorage` (readable by scripts on the page). A production setup would use an HttpOnly cookie plus CSRF protection.
- Browser notifications fire only while the app is open. Background delivery needs a service worker and a push backend.
- Text you type yourself is not translated; demo data is created in the language that is active at that moment.
