import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { COLORS } from '@/lib/theme';

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.ivory },
          headerTintColor: COLORS.charcoal,
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: COLORS.ivory },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="language" options={{ title: 'Language / மொழி / भाषा' }} />
        <Stack.Screen name="(auth)/login" options={{ title: 'Patron Sign In' }} />
        <Stack.Screen name="(auth)/register" options={{ title: 'Create Account' }} />
        <Stack.Screen name="products/index" options={{ title: 'Collection' }} />
        <Stack.Screen name="products/[slug]" options={{ title: 'Piece Details' }} />
        <Stack.Screen name="cart" options={{ title: 'Shopping Bag' }} />
        <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
        <Stack.Screen name="payment" options={{ title: 'Secure Payment' }} />
        <Stack.Screen name="order-confirmation" options={{ title: 'Order Confirmed' }} />
        <Stack.Screen name="orders/index" options={{ title: 'My Orders' }} />
        <Stack.Screen name="orders/[id]" options={{ title: 'Order Tracking' }} />
        <Stack.Screen name="addresses" options={{ title: 'Saved Addresses' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="appointments" options={{ title: 'Atelier Booking' }} />
        <Stack.Screen name="support" options={{ title: 'Concierge Support' }} />
      </Stack>
    </QueryClientProvider>
  );
}
