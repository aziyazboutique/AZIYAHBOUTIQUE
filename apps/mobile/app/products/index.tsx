import { formatCurrency, getEffectivePrice } from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';

export default function ProductListingScreen() {
  const params = useLocalSearchParams<{ category?: string; collection?: string }>();

  const { data } = useQuery({
    queryKey: ['mobile-products', params.category, params.collection],
    queryFn: () =>
      mobileApi.getProducts({
        category: params.category,
        collection: params.collection,
        limit: 24,
      }),
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.grid}>
      {(data?.items ?? []).map((item) => (
        <Pressable
          key={item.id}
          onPress={() => router.push(`/products/${item.slug}`)}
          style={styles.card}
        >
          {item.images[0]?.url && <Image source={{ uri: item.images[0].url }} style={styles.img} />}
          <View style={styles.body}>
            <Text numberOfLines={1} style={styles.name}>
              {item.name}
            </Text>
            <Text style={styles.price}>
              {formatCurrency(getEffectivePrice(item.basePrice, item.salePrice))}
            </Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  grid: { padding: 16, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  card: { width: '48%', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  img: { width: '100%', height: 190 },
  body: { padding: 10, gap: 4 },
  name: { fontSize: 13, fontWeight: '600', color: COLORS.charcoal },
  price: { fontSize: 13, fontWeight: '700', color: COLORS.champagne },
});
