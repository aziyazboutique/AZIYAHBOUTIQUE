import { formatCurrency, getEffectivePrice, getLocalizedText, translateCategoryName } from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function ExploreScreen() {
  const locale = useMobileStore((s) => s.locale);
  const [q, setQ] = useState('');

  const { data: categories } = useQuery({
    queryKey: ['mobile-categories'],
    queryFn: () => mobileApi.getCategories(),
  });

  const { data: results } = useQuery({
    queryKey: ['mobile-explore-search', q],
    queryFn: () => mobileApi.getProducts({ q, limit: 12 }),
    enabled: q.trim().length > 0,
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 18, gap: 16 }}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search sarees, Bandhgalas, hoodies, totes..."
        style={styles.input}
      />

      {q.trim().length > 0 ? (
        <View style={{ gap: 10 }}>
          {(results?.items ?? []).map((item) => (
            <Pressable
              key={item.id}
              onPress={() => router.push(`/products/${item.slug}`)}
              style={styles.resultRow}
            >
              {item.images[0]?.url && <Image source={{ uri: item.images[0].url }} style={styles.thumb} />}
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <Text style={styles.catTitle}>{getLocalizedText(item, 'name', locale)}</Text>
                <Text style={styles.price}>
                  {formatCurrency(getEffectivePrice(item.basePrice, item.salePrice))}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : (
        (categories ?? []).map((cat) => (
          <View key={cat.id} style={styles.card}>
            <Pressable
              onPress={() => router.push({ pathname: '/products', params: { category: cat.slug } })}
            >
              <Text style={styles.catTitle}>
                {translateCategoryName(cat.slug, cat.name, locale)}
              </Text>
              {cat.description && <Text style={styles.catDesc}>{cat.description}</Text>}
            </Pressable>

            {cat.children && cat.children.length > 0 && (
              <View style={styles.subWrap}>
                {cat.children.map((sub) => (
                  <Pressable
                    key={sub.id}
                    onPress={() => router.push({ pathname: '/products', params: { category: sub.slug } })}
                    style={styles.subChip}
                  >
                    <Text style={styles.subText}>{sub.name}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  input: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 13, fontSize: 14 },
  card: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 10 },
  catTitle: { fontSize: 17, fontWeight: '600', color: COLORS.charcoal },
  catDesc: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  subWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  subChip: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.ivory, paddingHorizontal: 10, paddingVertical: 6 },
  subText: { fontSize: 11, color: COLORS.charcoal },
  resultRow: { flexDirection: 'row', gap: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 10 },
  thumb: { width: 64, height: 82 },
  price: { fontSize: 14, color: COLORS.champagne, fontWeight: '700', marginTop: 4 },
});
