import apiClient from "./api-client";
import type { ApiEnvelope } from "@/types/api";

export interface HealthPayload {
  status: "UP" | "DOWN";
  service: string;
  profile: string;
  version: string;
  timestamp: string;
}

export const healthService = {
  async check(): Promise<HealthPayload> {
    const { data } = await apiClient.get<ApiEnvelope<HealthPayload>>(
      "/api/v1/health",
    );
    if (!data.data) {
      throw new Error("Empty health payload");
    }
    return data.data;
  },
};
