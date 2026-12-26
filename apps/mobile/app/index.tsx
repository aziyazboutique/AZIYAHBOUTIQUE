import { BRAND } from '@aziyah/shared';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { BmMonogram } from '@/components/BmMonogram';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function SplashGate() {
  const { hasSeenOnboarding } = useMobileStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 450);
    return () => clearTimeout(t);
  }, []);

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.ivory,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        <BmMonogram size={68} />
        <Text style={{ fontSize: 22, letterSpacing: 4, color: COLORS.charcoal, fontWeight: '600' }}>
          AZIYAH BOUTIQUE
        </Text>
        <Text style={{ fontSize: 11, letterSpacing: 4, color: COLORS.champagne }}>
          BOUTIQUE MOMENTS
        </Text>
        <Text style={{ fontSize: 12, fontStyle: 'italic', color: COLORS.muted }}>{BRAND.tagline}</Text>
        <ActivityIndicator color={COLORS.champagne} style={{ marginTop: 12 }} />
      </View>
    );
  }

  return <Redirect href={hasSeenOnboarding ? '/(tabs)' : '/onboarding'} />;
}
