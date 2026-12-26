import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@/lib/theme';

export default function MobileSupportScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>CLIENT CONCIERGE</Text>
        <Text style={styles.title}>Aziyah Boutique Support</Text>
        <Text style={styles.body}>
          Flagship Atelier: 14 Kala Ghoda Heritage Lane, Fort, Mumbai 400001
        </Text>
        <Text style={styles.body}>Hours: Tue – Sun, 11:00 AM – 8:00 PM IST</Text>
        <Pressable
          style={styles.btn}
          onPress={() => Linking.openURL('mailto:concierge@aziyahboutique.com')}
        >
          <Text style={styles.btnText}>EMAIL CONCIERGE</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory, padding: 20 },
  card: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 22, gap: 10 },
  eyebrow: { fontSize: 11, letterSpacing: 2, color: COLORS.champagne, fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '600', color: COLORS.charcoal },
  body: { fontSize: 14, color: COLORS.muted, lineHeight: 20 },
  btn: { backgroundColor: COLORS.charcoal, padding: 14, alignItems: 'center', marginTop: 8 },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
});
