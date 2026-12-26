import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@/lib/theme';

export default function OrderConfirmationScreen() {
  const { orderId, orderNumber } = useLocalSearchParams<{ orderId: string; orderNumber: string }>();

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>ATELIER CONFIRMATION</Text>
      <Text style={styles.title}>Thank You for Your Order</Text>
      <Text style={styles.ref}>{orderNumber}</Text>
      <Text style={styles.sub}>
        Your Boutique Moments pieces are being prepared with muslin gift wrapping.
      </Text>

      <Pressable style={styles.btn} onPress={() => router.replace(`/orders/${orderId}`)}>
        <Text style={styles.btnText}>TRACK ORDER</Text>
      </Pressable>
      <Pressable style={styles.outlineBtn} onPress={() => router.replace('/(tabs)')}>
        <Text style={styles.outlineText}>CONTINUE SHOPPING</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory, justifyContent: 'center', padding: 28, gap: 14 },
  eyebrow: { fontSize: 11, letterSpacing: 2.5, color: COLORS.champagne, fontWeight: '700' },
  title: { fontSize: 28, fontWeight: '600', color: COLORS.charcoal },
  ref: { fontSize: 18, fontWeight: '700', color: COLORS.charcoal },
  sub: { fontSize: 14, color: COLORS.muted, lineHeight: 20 },
  btn: { backgroundColor: COLORS.charcoal, padding: 15, alignItems: 'center', marginTop: 10 },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
  outlineBtn: { borderWidth: 1, borderColor: COLORS.charcoal, padding: 15, alignItems: 'center' },
  outlineText: { color: COLORS.charcoal, fontSize: 12, letterSpacing: 1.5 },
});
