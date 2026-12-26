import { formatCurrency } from '@aziyah/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';

export default function MobilePaymentScreen() {
  const { orderId, orderNumber } = useLocalSearchParams<{ orderId: string; orderNumber: string }>();

  const { data: gwOrder } = useQuery({
    queryKey: ['mobile-gw-order', orderId],
    queryFn: () => mobileApi.createPaymentOrder(orderId),
    enabled: Boolean(orderId),
  });

  const verifyMutation = useMutation({
    mutationFn: () =>
      mobileApi.verifyPayment({
        orderId,
        providerOrderId: gwOrder!.providerOrderId,
        providerPaymentId: gwOrder!.mockPaymentHint!.suggestedPaymentId,
        providerSignature: gwOrder!.mockPaymentHint!.suggestedSignature,
      }),
    onSuccess: () => {
      router.replace({
        pathname: '/order-confirmation',
        params: { orderId, orderNumber },
      });
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>RAZORPAY ADAPTER</Text>
        <Text style={styles.title}>Order {orderNumber}</Text>
        {gwOrder && (
          <Text style={styles.amount}>{formatCurrency(gwOrder.amountInPaise / 100)}</Text>
        )}
        <Text style={styles.sub}>
          Authorize this payment to complete server-side HMAC signature verification.
        </Text>
        <Pressable
          style={styles.btn}
          disabled={!gwOrder?.mockPaymentHint || verifyMutation.isPending}
          onPress={() => verifyMutation.mutate()}
        >
          <Text style={styles.btnText}>
            {verifyMutation.isPending ? 'VERIFYING...' : 'AUTHORIZE PAYMENT'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory, justifyContent: 'center', padding: 24 },
  card: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 24, gap: 12 },
  eyebrow: { fontSize: 11, letterSpacing: 2, color: COLORS.champagne, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '600', color: COLORS.charcoal },
  amount: { fontSize: 28, fontWeight: '700', color: COLORS.charcoal },
  sub: { fontSize: 13, color: COLORS.muted, lineHeight: 19 },
  btn: { backgroundColor: COLORS.charcoal, padding: 15, alignItems: 'center', marginTop: 8 },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
});
