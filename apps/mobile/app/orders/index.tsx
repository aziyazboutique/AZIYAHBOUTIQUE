import { formatCurrency, formatDate } from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';

export default function MobileOrdersScreen() {
  const { data: orders } = useQuery({
    queryKey: ['mobile-orders'],
    queryFn: () => mobileApi.getOrders(),
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 12 }}>
      {(orders ?? []).map((o) => (
        <Pressable
          key={o.id}
          onPress={() => router.push(`/orders/${o.id}`)}
          style={styles.card}
        >
          <View style={styles.row}>
            <Text style={styles.num}>{o.orderNumber}</Text>
            <Text style={styles.status}>{o.status}</Text>
          </View>
          <Text style={styles.meta}>
            {formatDate(o.createdAt)} · {o.items.length} piece(s)
          </Text>
          <Text style={styles.total}>{formatCurrency(o.totalAmount)}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  card: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  num: { fontSize: 15, fontWeight: '600', color: COLORS.charcoal },
  status: { fontSize: 11, color: COLORS.champagne, fontWeight: '700' },
  meta: { fontSize: 12, color: COLORS.muted },
  total: { fontSize: 16, fontWeight: '700', color: COLORS.charcoal },
});
