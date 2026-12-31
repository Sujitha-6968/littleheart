# LittleHeart

A care companion for families of babies with congenital heart disease (CHD): appointments, pump/feeding and medication reminders, growth and vitals trends, symptom log, reports, care team, milestones and a one-tap emergency card. English and German UI.

I built it for my own family, and as a full-stack portfolio project in the stack I used professionally: **Angular, C# / .NET, Entity Framework Core and Microsoft SQL Server**.

> LittleHeart is a personal log, not a medical device.

![Dashboard](docs/screenshots/dashboard-light.png)

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Angular 20 (zoneless, signals, standalone components, lazy routes), TypeScript, SCSS |
| Backend | ASP.NET Core Web API on .NET 10, C#, Entity Framework Core |
| Database | Microsoft SQL Server (Express / Developer / LocalDB), T-SQL views and tuning scripts |
| Auth | JWT bearer tokens, PBKDF2 password hashing, rate-limited auth endpoints |
| Tests | xUnit + `WebApplicationFactory` (backend), Jasmine/Karma (frontend) |
| CI / DevOps | GitHub Actions, Docker (SQL Server and API containers), Azure deployment guide |

## Architecture

```
 Angular 20 (browser)                    ASP.NET Core Web API                 SQL Server
┌───────────────────────┐   JSON/HTTPS  ┌──────────────────────────┐  EF Core  ┌────────────┐
│ features/  (pages)    │ ───────────►  │ Controllers              │ ───────►  │ Tables     │
│ core/stores (signals) │               │  OwnedCrudController<T>  │           │ Views      │
│ Collection<T> (REST)  │ ◄───────────  │ JWT auth, rate limiting  │ ◄───────  │ Indexes    │
│ SyncQueue, interceptor│               │ AppDbContext             │           └────────────┘
└───────────────────────┘               │  global query filter     │
                                        └──────────────────────────┘
```

```
backend/
  src/LittleHeart.Domain          entities and enums (no dependencies)
  src/LittleHeart.Infrastructure  AppDbContext, EF Core mapping, password hashing
  src/LittleHeart.Api             controllers, JWT, error handling, Program.cs
  tests/LittleHeart.Tests         xUnit: tenant isolation, API round trips, password hashing
frontend/                         Angular app (see frontend/README.md)
database/                         T-SQL: create DB, reporting views, query-tuning exercise
docs/                             design decisions, Azure deployment guide
```

Key ideas (details in [docs/design-decisions.md](docs/design-decisions.md)):

- **One user can never see another user's data.** Every user-owned table has a global EF Core query filter on `UserId`, and `SaveChanges` stamps the owner. Controllers cannot forget a `Where`.
- **One generic CRUD controller.** `OwnedCrudController<T>` implements list/get/create/update/delete once; each resource is a two-line subclass.
- **Frontend state stays signal-based.** `Collection<T>` keeps the same API as before the backend existed, but now updates the UI optimistically and syncs through a `SyncQueue` that keeps writes in order and rolls back on failure.
- **Security basics done properly.** PBKDF2 (600 000 iterations, random salt, constant-time compare), identical error for unknown user and wrong password, rate limiting on login, no `UserId` ever sent to clients, request size limits, RFC 7807 problem responses.
- **GDPR basics.** `GET /api/account/export` and `DELETE /api/account` / `DELETE /api/account/data`.
- **T-SQL where it belongs.** Reporting views with window functions (`LAG`, moving average) and an execution-plan exercise in `database/`.

## Prerequisites (all free)

| Tool | Notes |
|---|---|
| [Node.js 22 LTS](https://nodejs.org) | for the Angular app |
| [.NET 10 SDK](https://dotnet.microsoft.com/download) | `dotnet --version` should print `10.x` |
| Visual Studio 2026 Community **or** VS Code + C# Dev Kit | open `backend/LittleHeart.slnx` |
| SQL Server **Express**, **Developer** or **LocalDB** | free; or run it with Docker (below) |
| SSMS or Azure Data Studio | optional, to run the scripts in `database/` |

## Run it locally

### 1. Database (choose one)

**Docker (no SQL Server install):**

```bash
docker compose up -d
```

**LocalDB / SQL Express:** skip Docker and tell the API where your server is (see step 2).

### 2. API

```bash
cd backend/src/LittleHeart.Api
# Only if you do NOT use the Docker SQL Server. Pick the line that matches your install:
dotnet user-secrets set "ConnectionStrings:Default" "Server=(localdb)\\MSSQLLocalDB;Database=LittleHeart;Trusted_Connection=True;TrustServerCertificate=True"
# dotnet user-secrets set "ConnectionStrings:Default" "Server=localhost\\SQLEXPRESS;Database=LittleHeart;Trusted_Connection=True;TrustServerCertificate=True"

dotnet run        # http://localhost:5080
```

In Development the API creates the schema on first start (`DbInitializer`). Check `http://localhost:5080/health` and `http://localhost:5080/openapi/v1.json`. `LittleHeart.Api.http` has ready-made requests for Visual Studio / VS Code.

In Visual Studio: set `LittleHeart.Api` as startup project and press F5.

### 3. Frontend

```bash
cd frontend
npm install
npm start         # http://localhost:4200  (proxies /api to the API)
```

Register an account, then use **Dashboard → Load demo data**.

### 4. T-SQL scripts (optional)

Run `database/010_reporting_views.sql` after the tables exist, then try `database/020_query_tuning_demo.sql` with "Include Actual Execution Plan". See `database/README.md`.

## Tests

```bash
cd backend  && dotnet test                                  # xUnit (EF Core InMemory, no SQL Server needed)
cd frontend && npm test -- --watch=false --browsers=ChromeHeadless
cd frontend && npm run i18n:check                           # every UI string has a German translation
```

CI (`.github/workflows/ci.yml`) runs all of the above on every push.

## API overview

| Route | Purpose |
|---|---|
| `POST /api/auth/register`, `/login` | create account, get a JWT |
| `/api/appointments`, `/feeding-entries`, `/medications`, `/dose-logs`, `/questions`, `/vitals`, `/reports`, `/episodes`, `/care-team`, `/milestones` | CRUD for the signed-in user's data |
| `GET/PUT /api/documents/{baby\|feeding-plans\|emergency}` | per-user settings stored as JSON |
| `GET /api/insights/vitals-daily?days=30` | daily averages computed in SQL |
| `GET /api/account/export`, `DELETE /api/account/data`, `DELETE /api/account` | GDPR export and erasure |
| `GET /health` | health check including the database |

## Known limitations and next steps

- Schema comes from `EnsureCreated`. Next step: `dotnet ef migrations add InitialCreate` so changes are versioned (the initializer already applies migrations when they exist).
- Tokens are stored in `localStorage` (XSS trade-off). A production version would use an HttpOnly cookie plus CSRF protection, or refresh tokens.
- Browser notifications only fire while the app is open. Background delivery needs a service worker and push backend.
- Not deployed yet. See [docs/azure-deployment.md](docs/azure-deployment.md) for the planned Azure App Service + Azure SQL setup.
- Idea for an event-driven extension: publish domain events (for example "dose missed") through an outbox table to Azure Service Bus.

## Screenshots

| German | Mobile | Emergency card |
|---|---|---|
| ![](docs/screenshots/de-dashboard-light.png) | ![](docs/screenshots/dashboard-mobile.png) | ![](docs/screenshots/emergency-card.png) |

The screenshots show the Angular UI; the app now requires signing in.
