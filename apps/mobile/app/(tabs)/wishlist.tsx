import { formatCurrency, getEffectivePrice } from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function WishlistScreen() {
  const user = useMobileStore((s) => s.user);
  const { data: wishlist } = useQuery({
    queryKey: ['mobile-wishlist', user?.id],
    queryFn: () => mobileApi.getWishlist(),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Your Saved Pieces</Text>
        <Pressable style={styles.btn} onPress={() => router.push('/(auth)/login')}>
          <Text style={styles.btnText}>SIGN IN TO VIEW WISHLIST</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 12 }}>
      {(!wishlist || wishlist.length === 0) ? (
        <Text style={{ color: COLORS.muted, textAlign: 'center', marginTop: 40 }}>
          No saved items yet.
        </Text>
      ) : (
        wishlist.map((entry) => (
          <Pressable
            key={entry.id}
            onPress={() => router.push(`/products/${entry.product.slug}`)}
            style={styles.card}
          >
            {entry.product.images[0]?.url && (
              <Image source={{ uri: entry.product.images[0].url }} style={styles.img} />
            )}
            <View style={{ flex: 1, justifyContent: 'center', gap: 4 }}>
              <Text style={styles.title}>{entry.product.name}</Text>
              <Text style={styles.price}>
                {formatCurrency(getEffectivePrice(entry.product.basePrice, entry.product.salePrice))}
              </Text>
            </View>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  center: { flex: 1, backgroundColor: COLORS.ivory, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 },
  heading: { fontSize: 22, fontWeight: '600', color: COLORS.charcoal },
  btn: { backgroundColor: COLORS.charcoal, paddingHorizontal: 20, paddingVertical: 14 },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.5 },
  card: { flexDirection: 'row', gap: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 10 },
  img: { width: 70, height: 90 },
  title: { fontSize: 15, fontWeight: '600', color: COLORS.charcoal },
  price: { fontSize: 14, color: COLORS.champagne, fontWeight: '700' },
});
