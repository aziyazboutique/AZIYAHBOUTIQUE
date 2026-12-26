import { BRAND } from '@aziyah/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BmMonogram } from '@/components/BmMonogram';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function OnboardingScreen() {
  const setHasSeenOnboarding = useMobileStore((s) => s.setHasSeenOnboarding);

  const handleContinue = () => {
    setHasSeenOnboarding(true);
    router.replace('/(tabs)');
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <BmMonogram size={54} />
        <Text style={styles.eyebrow}>AZIYAH BOUTIQUE PRESENTS</Text>
        <Text style={styles.title}>Boutique Moments</Text>
        <Text style={styles.tagline}>{BRAND.tagline}</Text>
        <Text style={styles.body}>
          Handwoven Banarasi silks, architectural Bandhgala tailoring, and minimalist essentials—delivered with atelier care across India.
        </Text>
      </View>

      <View style={{ gap: 10 }}>
        <Pressable style={styles.button} onPress={handleContinue}>
          <Text style={styles.buttonText}>ENTER ATELIER</Text>
        </Pressable>
        <Pressable style={styles.outlineBtn} onPress={() => router.push('/language')}>
          <Text style={styles.outlineText}>LANGUAGE: EN · தமிழ் · हिन्दी</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.ivory,
    padding: 28,
    justifyContent: 'space-between',
    paddingTop: 100,
    paddingBottom: 48,
  },
  card: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    gap: 10,
  },
  eyebrow: { fontSize: 11, letterSpacing: 3, color: COLORS.champagne, fontWeight: '600', marginTop: 8 },
  title: { fontSize: 32, color: COLORS.charcoal, fontWeight: '600' },
  tagline: { fontSize: 13, fontStyle: 'italic', color: COLORS.champagne },
  body: { fontSize: 15, color: COLORS.muted, lineHeight: 22, marginTop: 4 },
  button: {
    backgroundColor: COLORS.charcoal,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: { color: COLORS.ivory, fontSize: 13, letterSpacing: 2, fontWeight: '600' },
  outlineBtn: { borderWidth: 1, borderColor: COLORS.border, paddingVertical: 14, alignItems: 'center' },
  outlineText: { color: COLORS.charcoal, fontSize: 11, letterSpacing: 1.5 },
});
