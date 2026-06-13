# Architecture — Hotel Booking & Management System

> Phase 1 baseline. Diagram and responsibilities below describe the
> skeleton that all subsequent phases will build on.

---

## High-level system view

```mermaid
flowchart LR
    subgraph Client["Browser (localhost:3000)"]
        UI["Next.js 15 App Router<br/>React 19 + TypeScript<br/>Tailwind + shadcn-style"]
        RQ["TanStack Query<br/>(server cache)"]
        Z["Zustand<br/>(auth store, local)"]
    end

    subgraph FE["Next.js Dev / Node server (localhost:3000)"]
        RW["next.config.ts rewrites<br/>/api/* → backend"]
    end

    subgraph BE["Spring Boot 3 backend (localhost:8080)"]
        direction TB
        SC["Security Filter Chain<br/>(CORS, stateless)"]
        EH["GlobalExceptionHandler<br/>→ ErrorResponse envelope"]
        C["Controllers<br/>(per-module @RestController)"]
        S["Services<br/>(@Transactional, business rules)"]
        R["Repositories<br/>(Spring Data JPA)"]
        M["Mappers (MapStruct)<br/>Entity ⇄ DTO"]
        V["Validators<br/>(Bean Validation)"]
    end

    subgraph DB["Database"]
        H2[("H2 in-memory<br/>(local profile)")]
        PG[("PostgreSQL 16<br/>(dev/prod profile)")]
        FW["Flyway migrations<br/>(db/migration/V*.sql)"]
    end

    UI -->|reads| RQ
    RQ -->|Axios HTTP/JSON| RW
    Z -.->|access token| RW
    RW -->|proxied request| SC
    SC --> C
    C --> S
    S --> R
    S --> M
    S --> V
    EH -.->|translates exceptions| C
    R --> H2
    R --> PG
    FW -.->|applies on startup| PG
```

---

## Backend module layout (per Clean Architecture)

Each domain module under `com/hotel/` is a self-contained vertical slice:

```
com.hotel.<module>/
├── controller/      # @RestController — HTTP entry points
├── service/         # @Service — business logic, @Transactional
├── repository/      # @Repository — Spring Data JPA
├── entity/          # @Entity — JPA-mapped domain objects
├── dto/             # Request/response payloads (NEVER expose entities)
├── mapper/          # MapStruct mappers Entity ⇄ DTO
└── validator/       # Custom bean-validation constraints
```

**Cross-cutting `common/`** holds the shared infrastructure every module
reuses: response envelopes, exception hierarchy, security/OpenAPI/JPA config,
and the `AuditableEntity` base class.

| Common artifact       | Reused by every module for                                     |
|-----------------------|----------------------------------------------------------------|
| `ApiResponse<T>`      | Standard success envelope                                       |
| `ErrorResponse`       | Standard error envelope (produced by `GlobalExceptionHandler`) |
| `PageResponse<T>`     | Paginated list responses                                       |
| `AuditableEntity`     | UUID PK + created_at/updated_at/created_by/updated_by/deleted_at |
| `BusinessException`   | Domain-level errors → mapped to HTTP status by the handler    |
| `SecurityConfig`      | CORS, stateless sessions, request authorisation               |
| `OpenApiConfig`       | Swagger UI + JWT bearer scheme                                 |

---

## Database conventions (applied to all tables from Phase 2 onward)

- **Primary key:** `id UUID` (database-generated)
- **Audit columns (mandatory on every table):**
  `created_at`, `updated_at`, `created_by`, `updated_by`, `deleted_at`
- **Naming:** tables plural `snake_case`; foreign keys `{table_singular}_id`
- **Soft delete:** rows are never hard-deleted; `deleted_at IS NULL` is
  enforced by `@SQLRestriction` on `AuditableEntity`
- **Migrations:** forward-only SQL files in
  `backend/src/main/resources/db/migration/V<n>__<description>.sql`
- **Audit automation:** `V1` installs the `fn_set_audit_columns()`
  trigger function; every business table attaches it via
  `BEFORE INSERT OR UPDATE` trigger so timestamps and `created_by`
  are maintained by the database, not by application code.

---

## Frontend feature-based layout

```
src/
├── app/                # App Router routes (one folder per URL segment)
├── components/         # Shared / generic UI primitives
├── features/           # Business features (one folder per module)
│   └── health/         #   e.g. health-badge.tsx, use-health.ts
├── services/           # Typed API clients (one file per backend module)
│   ├── api-client.ts   #   Axios instance + interceptors
│   └── health.service.ts
├── hooks/              # Cross-feature custom React hooks
├── store/              # Zustand stores (one file per store)
│   └── auth-store.ts
├── types/              # Shared TS types + Zod schemas
│   └── api.ts          #   ApiResponse, ErrorResponse, PageResponse
└── lib/                # Pure utility functions
    └── utils.ts        #   cn(), formatVnd(), formatDate()
```

The browser never talks to Spring Boot directly. Every request from
React Query / Axios goes to a relative path (e.g. `/api/v1/health`),
which Next.js proxies to `http://localhost:8080` via the
`rewrites()` block in `next.config.ts`.

---

## Request lifecycle (Phase 1 — health endpoint)

```mermaid
sequenceDiagram
    autonumber
    participant U as Browser
    participant FE as Next.js (port 3000)
    participant BE as Spring Boot (port 8080)
    participant DB as H2 / PostgreSQL

    U->>FE: GET /
    FE->>FE: Render landing page (HealthBadge mounts)
    U->>FE: GET /api/v1/health
    FE->>BE: GET /api/v1/health (rewrite proxy)
    BE->>BE: SecurityFilterChain → permitAll
    BE->>BE: HealthController.health()
    BE->>DB: SELECT 1 (Hibernate connection check)
    DB-->>BE: OK
    BE-->>FE: 200 ApiResponse{ status: UP, ... }
    FE-->>U: Render green "Backend UP" pill
```

---

## Security boundary (current state, Phase 1)

```mermaid
flowchart TB
    Browser["Browser<br/>http://localhost:3000"]
    Spring["Spring Security<br/>FilterChain"]
    Allow["permitAll()<br/>(Phase 1 placeholder)"]
    Deny["denyAll() / authenticated()<br/>(coming in Phase 2)"]
    Health["/api/v1/health"]
    Swagger["/v3/api-docs/**<br/>/swagger-ui/**"]
    Api["/api/v1/** (all business endpoints)"]

    Browser --> Spring
    Spring --> Allow
    Allow --> Health
    Allow --> Swagger
    Allow -.->|in Phase 2| Deny
    Deny --> Api
```

> Phase 1 keeps the chain permissive so we can verify connectivity.
> Phase 2 (Auth) will replace `permitAll()` for `/api/v1/**` business
> paths with `authenticated()` and add a `JwtAuthenticationFilter`
> that extracts the bearer token, validates it, and populates the
> `SecurityContext`.

---

## What this document does NOT cover yet

These are **intentionally deferred** to later phases and will be
described in `docs/phases/phase-XX.md` as they're built:

- Phase 2 — Auth: JWT issuance, refresh-token rotation, RBAC tables
- Phase 5 — Booking: pessimistic locking, double-booking prevention
- Phase 6 — Payment: VNPay / MoMo callback handling
- Phase 12 — Dashboard: analytics data flow
- All Docker / deployment / CI concerns (deferred to a future phase)
