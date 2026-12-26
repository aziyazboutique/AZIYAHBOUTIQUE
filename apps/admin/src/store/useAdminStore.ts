'use client';

import { UserSummary } from '@aziyah/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AdminAuthState {
  user: UserSummary | null;
  accessToken: string | null;
  refreshToken: string | null;
  setAuth: (user: UserSummary, accessToken: string, refreshToken: string) => void;
  clearAuth: () => void;
}

export const useAdminStore = create<AdminAuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      setAuth: (user, accessToken, refreshToken) =>
        set({ user, accessToken, refreshToken }),
      clearAuth: () => set({ user: null, accessToken: null, refreshToken: null }),
    }),
    {
      name: 'aziyah-boutique-admin-store',
    },
  ),
);
