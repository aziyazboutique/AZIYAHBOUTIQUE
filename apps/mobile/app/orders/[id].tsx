import { formatCurrency, formatDate } from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';

const STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export default function MobileOrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: order } = useQuery({
    queryKey: ['mobile-order', id],
    queryFn: () => mobileApi.getOrder(id),
    enabled: Boolean(id),
  });

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={{ color: COLORS.muted }}>Loading tracking details...</Text>
      </View>
    );
  }

  const activeIdx = STEPS.indexOf(order.status);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 14 }}>
      <View style={styles.card}>
        <Text style={styles.title}>{order.orderNumber}</Text>
        <Text style={styles.meta}>Placed {formatDate(order.createdAt)}</Text>
        <Text style={styles.total}>{formatCurrency(order.totalAmount)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Shipment Milestones</Text>
        {STEPS.map((st, idx) => (
          <View key={st} style={styles.stepRow}>
            <View style={[styles.dot, idx <= activeIdx && { backgroundColor: COLORS.champagne }]} />
            <Text style={{ color: idx <= activeIdx ? COLORS.charcoal : COLORS.muted, fontWeight: idx <= activeIdx ? '600' : '400' }}>
              {st}
            </Text>
          </View>
        ))}
        {order.shipment?.trackingNumber && (
          <Text style={styles.meta}>
            {order.shipment.carrier}: {order.shipment.trackingNumber}
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.ivory },
  card: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 8 },
  title: { fontSize: 20, fontWeight: '600', color: COLORS.charcoal },
  meta: { fontSize: 12, color: COLORS.muted },
  total: { fontSize: 18, fontWeight: '700', color: COLORS.charcoal },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: COLORS.charcoal, marginBottom: 4 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.border },
});
