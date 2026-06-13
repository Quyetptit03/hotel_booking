import { HealthBadge } from "@/features/health/health-badge";

/**
 * Landing page (Phase 1 placeholder).
 * Real home + search screens will replace this in later phases.
 */
export default function HomePage() {
  return (
    <main className="container flex min-h-screen flex-col items-center justify-center gap-6 py-12">
      <div className="space-y-3 text-center">
        <h1 className="text-4xl font-bold tracking-tight">Hotel Booking</h1>
        <p className="text-muted-foreground">
          Production-grade OTA platform — Phase 1 skeleton is up.
        </p>
      </div>

      <HealthBadge />

      <div className="grid grid-cols-1 gap-4 pt-8 sm:grid-cols-3">
        <Card title="Backend" body="Spring Boot 3 · Java 21 · PostgreSQL · Flyway" />
        <Card title="Frontend" body="Next.js 15 · React 19 · TypeScript · Tailwind" />
        <Card title="Docs" body="Swagger UI · /swagger-ui.html" />
      </div>
    </main>
  );
}

function Card({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border bg-card p-4 text-card-foreground shadow-sm">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
