import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Authentication state. Phase 1 only defines the shape and the
 * persistence strategy (localStorage) — actual login/refresh logic
 * is implemented in Phase 2.
 */
interface AuthState {
  accessToken: string | null;
  userId: string | null;
  email: string | null;
  roles: string[];

  setSession: (session: {
    accessToken: string;
    userId: string;
    email: string;
    roles: string[];
  }) => void;

  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      userId: null,
      email: null,
      roles: [],

      setSession: (session) => set(session),
      clear: () =>
        set({
          accessToken: null,
          userId: null,
          email: null,
          roles: [],
        }),
    }),
    { name: "hotel-auth" },
  ),
);
