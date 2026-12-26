'use client';

import { CurrencyCode, Locale, UserSummary } from '@aziyah/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

function generateSessionId() {
  return `guest_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
}

interface AppState {
  user: UserSummary | null;
  accessToken: string | null;
  refreshToken: string | null;
  cartSessionId: string;
  locale: Locale;
  currency: CurrencyCode;
  announcementDismissed: boolean;
  isCartDrawerOpen: boolean;
  quickViewSlug: string | null;
  setAuth: (user: UserSummary, accessToken: string, refreshToken: string) => void;
  clearAuth: () => void;
  setLocale: (locale: Locale) => void;
  setCurrency: (currency: CurrencyCode) => void;
  dismissAnnouncement: () => void;
  setCartDrawerOpen: (open: boolean) => void;
  setQuickViewSlug: (slug: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      cartSessionId: generateSessionId(),
      locale: 'en',
      currency: 'INR',
      announcementDismissed: false,
      isCartDrawerOpen: false,
      quickViewSlug: null,
      setAuth: (user, accessToken, refreshToken) =>
        set({ user, accessToken, refreshToken }),
      clearAuth: () => set({ user: null, accessToken: null, refreshToken: null }),
      setLocale: (locale) => set({ locale }),
      setCurrency: (currency) => set({ currency }),
      dismissAnnouncement: () => set({ announcementDismissed: true }),
      setCartDrawerOpen: (open) => set({ isCartDrawerOpen: open }),
      setQuickViewSlug: (slug) => set({ quickViewSlug: slug }),
    }),
    {
      name: 'aziyah-boutique-web-store',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        cartSessionId: state.cartSessionId,
        locale: state.locale,
        currency: state.currency,
      }),
    },
  ),
);
