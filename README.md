# Hotel Booking & Management System (OTA Platform)

A production-grade Online Travel Agency system — hotel search, booking, payment, and hotel operations.
This repository hosts **two independent projects** that communicate exclusively over REST:

- `backend/`  — Spring Boot 3 · Java 21 · PostgreSQL · Flyway
- `frontend/` — Next.js 15 · React 19 · TypeScript · Tailwind · Shadcn-style UI

> **Status: Phase 1 (Project Setup) — local development only.**
> Docker, deployment, and CI/CD are intentionally deferred to later phases.

---

## Prerequisites

| Tool   | Version  | Notes                                                          |
|--------|----------|----------------------------------------------------------------|
| JDK    | 21 (LTS) | Set `JAVA_HOME` and add `%JAVA_HOME%\bin` to `PATH`.           |
| Maven  | not required | `mvnw.cmd` is included in `backend/` and downloads its own.    |
| Node   | 20+      | Frontend build. Node 24 tested and working.                    |
| npm    | 10+      | Bundled with Node.                                             |
| Git    | any      | For source control.                                            |

> **PostgreSQL is NOT required for local development.** The `local` Spring profile
> uses an embedded H2 database with `ddl-auto=create-drop` so the backend boots
> with zero external services. Switch to the `dev` profile when you have a real
> Postgres available.

---

## Repository layout

```
hotel-booking-system/
├── backend/                     # Spring Boot 3 + Java 21
│   ├── .mvn/                    # Maven Wrapper
│   ├── mvnw.cmd                 # Windows wrapper (no system Maven needed)
│   ├── mvnw                     # POSIX wrapper
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/hotel/
│       │   │   ├── HotelBookingApplication.java
│       │   │   ├── common/
│       │   │   │   ├── base/        # AuditableEntity, HealthController
│       │   │   │   ├── config/      # Security, OpenAPI, JPA Auditing
│       │   │   │   ├── exception/   # BusinessException, GlobalExceptionHandler
│       │   │   │   └── response/    # ApiResponse, ErrorResponse, PageResponse
│       │   │   ├── auth/            # (Phase 2)
│       │   │   ├── user/            # (Phase 2)
│       │   │   ├── hotel/           # (Phase 3)
│       │   │   └── ...              # (other modules)
│       │   └── resources/
│       │       ├── application.yml          # common config
│       │       ├── application-local.yml    # H2, no external deps
│       │       ├── application-dev.yml      # PostgreSQL
│       │       ├── application-prod.yml
│       │       └── db/migration/            # Flyway SQL
│       └── test/
│           └── java/com/hotel/
│
├── frontend/                    # Next.js 15 + React 19
│   ├── package.json
│   ├── next.config.ts
│   ├── tailwind.config.ts
│   └── src/
│       ├── app/                 # Routes (App Router)
│       │   ├── layout.tsx
│       │   ├── page.tsx
│       │   ├── providers.tsx
│       │   └── globals.css
│       ├── components/          # (Phase 2+)
│       ├── features/            # Feature-based business modules
│       │   └── health/health-badge.tsx
│       ├── services/            # API clients (Axios)
│       │   ├── api-client.ts
│       │   └── health.service.ts
│       ├── hooks/               # (Phase 2+)
│       ├── store/               # Zustand stores
│       │   └── auth-store.ts
│       ├── types/               # Shared TS types + Zod schemas
│       │   └── api.ts
│       └── lib/
│           └── utils.ts
│
└── docs/
    ├── architecture.md
    └── phases/
```

---

## Run locally — step by step

You will need **two terminals** open: one for the backend, one for the frontend.

### 1. Start the backend (Spring Boot, H2 embedded)

Open a terminal at the repository root, then:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

> **First run only**: the wrapper downloads Apache Maven 3.9.9 to
> `%USERPROFILE%\.m2\wrapper\dists\…` (≈10 MB, once per machine).
> Subsequent runs are instant.

If you have a system Maven (3.9+) you can also use `mvn spring-boot:run`.

What you should see:
- `The following 1 profile is active: "local"`
- `HikariPool-1 - Added connection conn0: url=jdbc:h2:mem:hotel_booking_local user=SA`
- `Tomcat started on port 8080 (http) with context path '/'`
- `Started HotelBookingApplication in N seconds`
- `[HealthLogger] BOOT-OK  service=hotel-booking-backend  port=8080  profiles=[local]`

The default profile is `local`, so no Postgres, no SMTP, no external services are needed.

Verify the health endpoint:

```powershell
curl http://localhost:8080/api/v1/health
```

Expected response:

```json
{
  "success": true,
  "code": 200,
  "message": "OK",
  "data": {
    "status": "UP",
    "service": "hotel-booking-backend",
    "profile": "local",
    "version": "0.0.1",
    "timestamp": "2026-06-13T..."
  },
  "timestamp": "2026-06-13T..."
}
```

You can also browse:
- Swagger UI:  <http://localhost:8080/swagger-ui.html>
- OpenAPI JSON: <http://localhost:8080/v3/api-docs>
- Actuator:     <http://localhost:8080/actuator/health>

### 2. Start the frontend (Next.js)

```powershell
cd frontend
npm install           # only on first run
npm run dev
```

The dev server boots on <http://localhost:3000>.

The landing page shows a small status pill — it polls `GET /api/v1/health` every
30 seconds. If the backend is running, the pill is **green**; otherwise it shows
**Backend unreachable — click to retry**.

The Next.js dev server proxies `/api/*` to the Spring Boot backend at
`http://localhost:8080`, so the browser never sees the backend's origin directly.

### 3. (Optional) Use the real PostgreSQL profile

If you have a PostgreSQL instance available, point the backend at it:

```powershell
cd backend
.\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=dev `
  -Dspring-boot.run.arguments="--DB_HOST=localhost --DB_PORT=5432 --DB_NAME=hotel_booking --DB_USER=hotel_user --DB_PASSWORD=hotel_pass"
```

In the `dev` profile, Flyway is enabled and will run `V1__init_audit_function.sql`
to create the shared audit trigger function.

---

## Verifying the build

### Backend

```powershell
cd backend
.\mvnw.cmd clean package -DskipTests          # compile only
.\mvnw.cmd test                               # unit tests (Phase 1 has one sanity test)
```

### Frontend

```powershell
cd frontend
npm run type-check                     # TypeScript type check
npm run build                          # production build
npm run lint                           # ESLint
```

---

## Configuration profiles

| Profile | DB          | Flyway | Mail  | Use for                              |
|---------|-------------|--------|-------|--------------------------------------|
| `local` | H2 in-memory | off    | off   | Day-to-day local dev. **Default.**   |
| `dev`   | PostgreSQL  | on     | SMTP  | When you have a real Postgres.       |
| `prod`  | PostgreSQL  | on     | SMTP  | Production deployments (later).      |

Override the active profile with `--spring.profiles.active=…` or the
`SPRING_PROFILES_ACTIVE` environment variable.

---

## Tech stack summary

### Backend
- Java 21, Spring Boot 3.3, Spring Security, Spring Data JPA
- PostgreSQL (prod) / H2 (local), Flyway migrations
- JWT (jjwt 0.12) — wired in Phase 2
- MapStruct, Lombok, Bean Validation
- springdoc-openapi (Swagger UI)

### Frontend
- Next.js 15 (App Router, standalone output)
- React 19, TypeScript 5.6
- Tailwind CSS 3, shadcn-style theme tokens
- Axios, TanStack Query (React Query), Zustand
- React Hook Form, Zod

---

## Phase 1 deliverables — what's in place

- [x] Folder structure for 13 backend modules
- [x] Maven build with all required dependencies
- [x] `application-{local,dev,prod}.yml` profiles
- [x] `AuditableEntity` base (UUID PK + audit fields + soft delete)
- [x] `ApiResponse<T>`, `ErrorResponse`, `PageResponse<T>` envelopes
- [x] `BusinessException` hierarchy + `GlobalExceptionHandler`
- [x] Security filter chain skeleton (CORS, stateless)
- [x] `JpaAuditingConfig` (auto-populates `created_by`/`updated_by`)
- [x] Swagger / OpenAPI config (with JWT bearer scheme)
- [x] Flyway `V1` — `fn_set_audit_columns()` trigger function
- [x] `GET /api/v1/health` working
- [x] Next.js 15 project, TypeScript, Tailwind, ESLint
- [x] Axios client with interceptors + `ErrorEnvelope` normalisation
- [x] Zustand auth store (shape only, real auth in Phase 2)
- [x] React Query provider wired at the root
- [x] `HealthBadge` on the landing page proving the end-to-end wiring
- [x] `README.md` (this file) and `docs/architecture.md`
- [ ] Docker, docker-compose, CI/CD — **deferred to a later phase**

---

## Next phase

**Phase 2 — Auth Module** (User, Role, Permission, JWT authentication,
refresh-token rotation, email verification, password reset, account
lockout, login audit log) is next, pending approval.
