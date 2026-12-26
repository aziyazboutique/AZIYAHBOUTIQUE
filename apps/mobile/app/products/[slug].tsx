import { formatCurrency, getEffectivePrice } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';

export default function MobileProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const queryClient = useQueryClient();
  const [variantId, setVariantId] = useState('');
  const [message, setMessage] = useState('');

  const { data: product } = useQuery({
    queryKey: ['mobile-product', slug],
    queryFn: () => mobileApi.getProduct(slug),
  });

  useEffect(() => {
    if (product && product.variants.length > 0 && !variantId) {
      setVariantId(product.variants[0].id);
    }
  }, [product, variantId]);

  const addMutation = useMutation({
    mutationFn: () => mobileApi.addCartItem(variantId, 1),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mobile-cart'] });
      setMessage('Added to Shopping Bag');
    },
  });

  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={{ color: COLORS.muted }}>Loading Atelier Piece...</Text>
      </View>
    );
  }

  const activeVariant = product.variants.find((v) => v.id === variantId) || product.variants[0];
  const price = getEffectivePrice(product.basePrice, product.salePrice, activeVariant?.priceOverride);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {product.images[0]?.url && <Image source={{ uri: product.images[0].url }} style={styles.heroImg} />}
      <View style={styles.body}>
        <Text style={styles.eyebrow}>{product.collectionTag || product.category.name}</Text>
        <Text style={styles.title}>{product.name}</Text>
        <Text style={styles.price}>{formatCurrency(price)}</Text>
        <Text style={styles.desc}>{product.description}</Text>

        <Text style={styles.label}>SELECT SIZE &amp; SHADE</Text>
        <View style={styles.variantsWrap}>
          {product.variants.map((v) => (
            <Pressable
              key={v.id}
              onPress={() => setVariantId(v.id)}
              style={[styles.varChip, v.id === activeVariant?.id && styles.varActive]}
            >
              <Text style={[styles.varText, v.id === activeVariant?.id && { color: COLORS.ivory }]}>
                {v.size} · {v.color} ({v.stock})
              </Text>
            </Pressable>
          ))}
        </View>

        {message ? <Text style={styles.msg}>{message}</Text> : null}

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <Pressable
            style={[styles.btn, { flex: 1 }]}
            onPress={() => addMutation.mutate()}
            disabled={addMutation.isPending}
          >
            <Text style={styles.btnText}>ADD TO BAG</Text>
          </Pressable>
          <Pressable style={styles.outlineBtn} onPress={() => router.push('/cart')}>
            <Text style={styles.outlineText}>VIEW BAG</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.ivory },
  heroImg: { width: '100%', height: 420 },
  body: { padding: 20, gap: 10 },
  eyebrow: { fontSize: 11, letterSpacing: 2, color: COLORS.champagne, textTransform: 'uppercase' },
  title: { fontSize: 26, fontWeight: '600', color: COLORS.charcoal },
  price: { fontSize: 20, fontWeight: '700', color: COLORS.charcoal },
  desc: { fontSize: 14, color: COLORS.muted, lineHeight: 20 },
  label: { fontSize: 11, letterSpacing: 1.5, color: COLORS.charcoal, marginTop: 8, fontWeight: '600' },
  variantsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  varChip: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white, paddingHorizontal: 12, paddingVertical: 8 },
  varActive: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  varText: { fontSize: 12, color: COLORS.charcoal },
  msg: { fontSize: 12, color: COLORS.success, fontWeight: '600' },
  btn: { backgroundColor: COLORS.charcoal, padding: 15, alignItems: 'center' },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
  outlineBtn: { borderWidth: 1, borderColor: COLORS.charcoal, paddingHorizontal: 16, justifyContent: 'center' },
  outlineText: { fontSize: 12, color: COLORS.charcoal, fontWeight: '600' },
});
