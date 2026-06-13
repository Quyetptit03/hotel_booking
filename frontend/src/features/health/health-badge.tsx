"use client";

import { useQuery } from "@tanstack/react-query";
import { healthService, type HealthPayload } from "@/services/health.service";

/**
 * Tiny client component that polls the backend's /api/v1/health endpoint
 * and renders a coloured status pill. Used on the landing page to prove
 * end-to-end connectivity during Phase 1.
 */
export function HealthBadge() {
  const { data, isLoading, isError, refetch, isFetching } = useQuery<HealthPayload>({
    queryKey: ["health"],
    queryFn: healthService.check,
    refetchInterval: 30_000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-full border px-3 py-1 text-sm text-muted-foreground">
        <span className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground" />
        Checking backend…
      </div>
    );
  }

  if (isError || !data) {
    return (
      <button
        type="button"
        onClick={() => refetch()}
        className="flex items-center gap-2 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1 text-sm text-destructive hover:bg-destructive/20"
      >
        <span className="h-2 w-2 rounded-full bg-destructive" />
        Backend unreachable — click to retry
      </button>
    );
  }

  const up = data.status === "UP";
  return (
    <div className="flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-sm text-card-foreground shadow-sm">
      <span
        className={`h-2 w-2 rounded-full ${
          up ? "bg-emerald-500" : "bg-destructive"
        } ${isFetching ? "animate-pulse" : ""}`}
      />
      <span className="font-medium">{up ? "Backend UP" : "Backend DOWN"}</span>
      <span className="text-muted-foreground">·</span>
      <span className="text-muted-foreground">{data.service}</span>
      <span className="text-muted-foreground">·</span>
      <span className="text-muted-foreground">{data.profile}</span>
    </div>
  );
}
