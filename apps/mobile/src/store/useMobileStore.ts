import AsyncStorage from '@react-native-async-storage/async-storage';
import { Locale, UserSummary } from '@aziyah/shared';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface MobileState {
  user: UserSummary | null;
  accessToken: string | null;
  refreshToken: string | null;
  cartSessionId: string;
  locale: Locale;
  hasSeenOnboarding: boolean;
  biometricEnabled: boolean;
  setAuth: (user: UserSummary, accessToken: string, refreshToken: string) => void;
  clearAuth: () => void;
  setLocale: (locale: Locale) => void;
  setHasSeenOnboarding: (v: boolean) => void;
  setBiometricEnabled: (v: boolean) => void;
}

export const useMobileStore = create<MobileState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      cartSessionId: `mobile_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`,
      locale: 'en',
      hasSeenOnboarding: false,
      biometricEnabled: false,
      setAuth: (user, accessToken, refreshToken) =>
        set({ user, accessToken, refreshToken }),
      clearAuth: () => set({ user: null, accessToken: null, refreshToken: null }),
      setLocale: (locale) => set({ locale }),
      setHasSeenOnboarding: (v) => set({ hasSeenOnboarding: v }),
      setBiometricEnabled: (v) => set({ biometricEnabled: v }),
    }),
    {
      name: 'aziyah-mobile-store',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
