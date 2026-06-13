"use client";

import axios, { AxiosError, type AxiosInstance } from "axios";
import { useAuthStore } from "@/store/auth-store";
import type { ErrorEnvelope } from "@/types/api";

/**
 * Singleton Axios instance. All API calls in the app MUST go through
 * this client so the Authorization header and 401-refresh logic are
 * applied uniformly.
 *
 * Phase 1 keeps the refresh-token interceptor as a no-op (auth store
 * is empty). Phase 2 will wire the real refresh flow.
 */
const apiClient: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080",
  withCredentials: true, // send HttpOnly refresh-token cookie
  timeout: 20_000,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError<ErrorEnvelope>) => {
    // Normalise error into a predictable shape.
    if (error.response?.data) {
      return Promise.reject(error.response.data);
    }
    return Promise.reject({
      success: false,
      code: 0,
      message: error.message || "Network error",
      timestamp: new Date().toISOString(),
    } satisfies ErrorEnvelope);
  },
);

export default apiClient;
