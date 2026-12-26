import { formatCurrency } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';

export default function MobileCartScreen() {
  const queryClient = useQueryClient();
  const { data: cart } = useQuery({
    queryKey: ['mobile-cart'],
    queryFn: () => mobileApi.getCart(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, qty }: { id: string; qty: number }) => mobileApi.updateCartItem(id, qty),
    onSuccess: (next) => queryClient.setQueryData(['mobile-cart'], next),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => mobileApi.removeCartItem(id),
    onSuccess: (next) => queryClient.setQueryData(['mobile-cart'], next),
  });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {!cart || cart.items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Your Shopping Bag is Empty</Text>
            <Pressable style={styles.btn} onPress={() => router.push('/products')}>
              <Text style={styles.btnText}>EXPLORE COLLECTIONS</Text>
            </Pressable>
          </View>
        ) : (
          cart.items.map((item) => (
            <View key={item.id} style={styles.item}>
              <Text style={styles.name}>{item.variant.product.name}</Text>
              <Text style={styles.meta}>
                {item.variant.size} · {item.variant.color}
              </Text>
              <View style={styles.row}>
                <View style={styles.qtyBox}>
                  <Pressable
                    onPress={() =>
                      item.quantity > 1
                        ? updateMutation.mutate({ id: item.id, qty: item.quantity - 1 })
                        : removeMutation.mutate(item.id)
                    }
                    style={styles.qtyBtn}
                  >
                    <Text>-</Text>
                  </Pressable>
                  <Text style={{ paddingHorizontal: 12 }}>{item.quantity}</Text>
                  <Pressable
                    onPress={() => updateMutation.mutate({ id: item.id, qty: item.quantity + 1 })}
                    style={styles.qtyBtn}
                  >
                    <Text>+</Text>
                  </Pressable>
                </View>
                <Text style={styles.price}>{formatCurrency(item.lineTotal)}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {cart && cart.items.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.row}>
            <Text style={{ color: COLORS.muted }}>Subtotal</Text>
            <Text style={styles.total}>{formatCurrency(cart.subtotal)}</Text>
          </View>
          <Pressable style={styles.btn} onPress={() => router.push('/checkout')}>
            <Text style={styles.btnText}>PROCEED TO CHECKOUT</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  empty: { paddingTop: 80, alignItems: 'center', gap: 14 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: COLORS.charcoal },
  item: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 14, gap: 6 },
  name: { fontSize: 15, fontWeight: '600', color: COLORS.charcoal },
  meta: { fontSize: 12, color: COLORS.muted },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  qtyBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  qtyBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  price: { fontSize: 15, fontWeight: '700', color: COLORS.charcoal },
  footer: { backgroundColor: COLORS.white, borderTopWidth: 1, borderColor: COLORS.border, padding: 16, gap: 12 },
  total: { fontSize: 20, fontWeight: '700', color: COLORS.charcoal },
  btn: { backgroundColor: COLORS.charcoal, padding: 15, alignItems: 'center' },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
});
