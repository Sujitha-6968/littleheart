# Design decisions

Short answers to "why did you do it this way?", with the trade-off each time.

## Backend

**Layers: Domain / Infrastructure / Api.**
Domain has no dependencies, Infrastructure owns EF Core, Api owns HTTP. The dependency direction keeps the model testable without a web server. Trade-off: for an app this size one project would be enough; the split is there to show the boundaries.

**Multi-tenancy through a global query filter.**
`AppDbContext` adds `HasQueryFilter(x => x.UserId == CurrentUserId)` to every `OwnedEntity`, and `SaveChanges` stamps `UserId` on new rows and refuses to change it on updates. A controller that forgets a `Where` still cannot leak data. Covered by `TenantIsolationTests` and `ApiTests.Users_cannot_see_each_others_data`. Trade-off: the filter is invisible, so reporting code that needs all users must call `IgnoreQueryFilters()` on purpose (the duplicate-id check in the CRUD controller does).

**`OwnedCrudController<T>`.**
List, get, create, update and delete are written once. Each resource is a route plus a type; resource-specific rules go in a `ValidateAsync` override (`DoseLogsController` checks the medication belongs to the caller). Trade-off: entities are exposed directly as API models. With richer rules I would introduce DTOs and mapping.

**No over-posting.**
`UserId` is `[JsonIgnore]`, so a client can neither send nor read it; the server takes it from the JWT.

**Passwords.**
PBKDF2-SHA256, 600 000 iterations, 16-byte random salt, stored as `v1.iterations.salt.hash` so the cost can be raised later. Comparison uses `CryptographicOperations.FixedTimeEquals`. Login returns the same message for "no such user" and "wrong password".

**JWT.**
HMAC-signed, 8 h lifetime, `sub` and `email` claims, `MapInboundClaims = false` so claim names stay as issued. The signing key must be at least 32 characters and comes from user-secrets or environment variables, never from git. Trade-off: no refresh tokens or revocation yet.

**Rate limiting.**
A fixed-window limiter (10 requests per minute per IP) on the auth endpoints slows password guessing.

**Errors.**
One `IExceptionHandler` turns exceptions into RFC 7807 problem responses, so controllers contain no try/catch and the client always gets the same error shape.

**Schema management.**
`DbInitializer` applies migrations when they exist and otherwise calls `EnsureCreated`, so the project runs on day one. Next step is `dotnet ef migrations add InitialCreate`.

**SQL Server specifics.**
`DoseLog` has two paths to the user (directly and through `Medication`), which SQL Server rejects as multiple cascade paths, so the direct foreign key uses `NoAction`. The unique index on `(UserId, MedicationId, Slot)` guarantees one log per scheduled dose. Composite indexes on `(UserId, date)` match the app's filter plus sort. `EnableRetryOnFailure` handles transient errors, which matters on Azure SQL.

**Where SQL beats LINQ.**
`/api/insights/vitals-daily` groups in SQL and projects to a DTO (`AsNoTracking`, no entity materialisation). `database/010_reporting_views.sql` uses `LAG` and a moving average that would be awkward in LINQ.

**GDPR basics.**
Export and erase endpoints for the signed-in user. The data is health-related, so a real deployment also needs encryption at rest, access logging, a privacy policy and a hosting region decision.

## Frontend

**Optimistic UI plus `SyncQueue`.**
The list updates immediately, then the request is queued. Ordered writes avoid races between dependent requests. On failure the list reloads from the server and a toast explains why. Trade-off: no offline queue; if the network is down, changes are rolled back.

**Why not RxJS everywhere?**
State is synchronous and lives in signals. HTTP calls are wrapped with `firstValueFrom`. For streams (search-as-you-type, websockets) I would use RxJS and `toSignal`.

**Why not Angular Material or NgRx?**
The app is small enough that a design-token stylesheet and signal stores are clearer, and the bundle stays tiny. For a larger team I would reconsider both.

**Token in `localStorage`.**
Simple and works with the interceptor, but readable by scripts on the page (XSS). Production alternative: HttpOnly, SameSite cookie plus CSRF protection.

## Testing

- Backend: unit tests (password hasher), data-layer tests (tenant isolation with the InMemory provider) and integration tests that boot the real API with `WebApplicationFactory`.
- Frontend: Jasmine/Karma specs for `Collection`, the auth interceptor and `I18n`.
- Gap: the InMemory provider is not SQL Server. Next step is integration tests against a real SQL Server container (Testcontainers) to cover SQL-specific behaviour.
