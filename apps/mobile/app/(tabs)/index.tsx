import {
  formatCurrency,
  getEffectivePrice,
  getLocalizedText,
  getMessages,
  translateCategoryName,
} from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { Link, router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BmMonogram } from '@/components/BmMonogram';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function MobileHomeScreen() {
  const locale = useMobileStore((s) => s.locale);
  const t = getMessages(locale);

  const { data } = useQuery({
    queryKey: ['mobile-home'],
    queryFn: () => mobileApi.getHome(),
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      {/* Editorial Hero */}
      <View style={styles.hero}>
        <View style={styles.heroHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <BmMonogram size={36} />
            <View>
              <Text style={styles.eyebrow}>{t.brand.name}</Text>
              <Text style={styles.heroTitle}>{t.home.heroTitle}</Text>
            </View>
          </View>
        </View>
        <Text style={styles.heroSub}>{t.home.heroSubtitle}</Text>
        <Link href="/products" asChild>
          <Pressable style={styles.ctaBtn}>
            <Text style={styles.ctaText}>{t.home.exploreCollection}</Text>
          </Pressable>
        </Link>
      </View>

      {/* Featured Categories */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t.home.featuredCategoriesTitle}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
          {(data?.categories ?? []).map((c) => (
            <Pressable
              key={c.id}
              onPress={() => router.push({ pathname: '/products', params: { category: c.slug } })}
              style={styles.catChip}
            >
              <Text style={styles.catChipText}>
                {translateCategoryName(c.slug, c.name, locale)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Just Arrived */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t.home.newArrivalsTitle}</Text>
        <View style={styles.grid}>
          {(data?.newArrivals ?? []).slice(0, 6).map((item) => {
            const price = getEffectivePrice(item.basePrice, item.salePrice);
            return (
              <Pressable
                key={item.id}
                onPress={() => router.push(`/products/${item.slug}`)}
                style={styles.card}
              >
                {item.images[0]?.url ? (
                  <Image source={{ uri: item.images[0].url }} style={styles.cardImg} />
                ) : (
                  <View style={[styles.cardImg, { backgroundColor: COLORS.beige }]} />
                )}
                <View style={styles.cardBody}>
                  <Text numberOfLines={1} style={styles.cardName}>
                    {getLocalizedText(item, 'name', locale)}
                  </Text>
                  <Text style={styles.cardPrice}>{formatCurrency(price)}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  hero: {
    backgroundColor: COLORS.beige,
    padding: 22,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  heroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontSize: 10, letterSpacing: 2.5, color: COLORS.champagne, fontWeight: '700', textTransform: 'uppercase' },
  heroTitle: { fontSize: 24, color: COLORS.charcoal, fontWeight: '600' },
  heroSub: { fontSize: 13, color: COLORS.muted, lineHeight: 19 },
  ctaBtn: { backgroundColor: COLORS.charcoal, paddingVertical: 12, paddingHorizontal: 18, alignSelf: 'flex-start', marginTop: 4 },
  ctaText: { color: COLORS.ivory, fontSize: 11, letterSpacing: 1.5, fontWeight: '600', textTransform: 'uppercase' },
  section: { padding: 20 },
  sectionTitle: { fontSize: 20, color: COLORS.charcoal, fontWeight: '600' },
  catChip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
  },
  catChipText: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, color: COLORS.charcoal },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 12, gap: 12 },
  card: { width: '48%', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  cardImg: { width: '100%', height: 180 },
  cardBody: { padding: 10, gap: 4 },
  cardName: { fontSize: 13, color: COLORS.charcoal, fontWeight: '500' },
  cardPrice: { fontSize: 13, color: COLORS.champagne, fontWeight: '700' },
});
