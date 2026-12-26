import { SUPPORTED_LOCALES } from '@aziyah/shared';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function LanguageSelectionScreen() {
  const { locale, setLocale } = useMobileStore();

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>MULTILINGUAL EXPERIENCE</Text>
      <Text style={styles.title}>Select Your Language</Text>

      <View style={styles.list}>
        {SUPPORTED_LOCALES.map((loc) => {
          const active = locale === loc.code;
          return (
            <Pressable
              key={loc.code}
              onPress={() => {
                setLocale(loc.code);
                router.back();
              }}
              style={[styles.card, active && { borderColor: COLORS.champagne }]}
            >
              <View>
                <Text style={styles.label}>{loc.label}</Text>
                <Text style={styles.native}>{loc.nativeLabel}</Text>
              </View>
              {active && <Check size={20} color={COLORS.champagne} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory, padding: 24, gap: 12 },
  eyebrow: { fontSize: 11, letterSpacing: 2.5, color: COLORS.champagne, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '600', color: COLORS.charcoal, marginBottom: 8 },
  list: { gap: 12 },
  card: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: { fontSize: 16, fontWeight: '600', color: COLORS.charcoal },
  native: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
});
