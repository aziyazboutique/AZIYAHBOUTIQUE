import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function MobileCheckoutScreen() {
  const user = useMobileStore((s) => s.user);
  const queryClient = useQueryClient();
  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'COD'>('ONLINE');
  const [couponCode, setCouponCode] = useState('');
  const [address, setAddress] = useState({
    fullName: user ? `${user.firstName} ${user.lastName}` : '',
    phone: user?.phone || '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [error, setError] = useState('');

  const orderMutation = useMutation({
    mutationFn: () =>
      mobileApi.createOrder({
        paymentMethod,
        shippingAddress: address,
        couponCode: couponCode || undefined,
      }),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['mobile-cart'] });
      if (paymentMethod === 'ONLINE') {
        router.replace({
          pathname: '/payment',
          params: { orderId: order.id, orderNumber: order.orderNumber },
        });
      } else {
        router.replace({
          pathname: '/order-confirmation',
          params: { orderId: order.id, orderNumber: order.orderNumber },
        });
      }
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Checkout failed'),
  });

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Sign In to Checkout</Text>
        <Pressable style={styles.btn} onPress={() => router.push('/(auth)/login')}>
          <Text style={styles.btnText}>SIGN IN</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <Text style={styles.heading}>Delivery Details</Text>
      <TextInput placeholder="Full Name" value={address.fullName} onChangeText={(v) => setAddress({ ...address, fullName: v })} style={styles.input} />
      <TextInput placeholder="Phone" value={address.phone} onChangeText={(v) => setAddress({ ...address, phone: v })} style={styles.input} />
      <TextInput placeholder="Street Address" value={address.line1} onChangeText={(v) => setAddress({ ...address, line1: v })} style={styles.input} />
      <TextInput placeholder="City" value={address.city} onChangeText={(v) => setAddress({ ...address, city: v })} style={styles.input} />
      <TextInput placeholder="State" value={address.state} onChangeText={(v) => setAddress({ ...address, state: v })} style={styles.input} />
      <TextInput placeholder="Postal Code" value={address.postalCode} onChangeText={(v) => setAddress({ ...address, postalCode: v })} style={styles.input} />
      <TextInput placeholder="Coupon Code (e.g. BOUTIQUE10)" value={couponCode} onChangeText={(v) => setCouponCode(v.toUpperCase())} style={styles.input} />

      <Text style={styles.heading}>Payment Method</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable
          onPress={() => setPaymentMethod('ONLINE')}
          style={[styles.payChip, paymentMethod === 'ONLINE' && styles.payActive]}
        >
          <Text style={[styles.payText, paymentMethod === 'ONLINE' && { color: COLORS.ivory }]}>
            Online (Razorpay)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setPaymentMethod('COD')}
          style={[styles.payChip, paymentMethod === 'COD' && styles.payActive]}
        >
          <Text style={[styles.payText, paymentMethod === 'COD' && { color: COLORS.ivory }]}>
            Cash on Delivery
          </Text>
        </Pressable>
      </View>

      {error ? <Text style={{ color: COLORS.danger }}>{error}</Text> : null}

      <Pressable style={styles.btn} onPress={() => orderMutation.mutate()} disabled={orderMutation.isPending}>
        <Text style={styles.btnText}>{orderMutation.isPending ? 'PLACING ORDER...' : 'PLACE ORDER'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  center: { flex: 1, backgroundColor: COLORS.ivory, justifyContent: 'center', alignItems: 'center', gap: 14 },
  heading: { fontSize: 18, fontWeight: '600', color: COLORS.charcoal, marginTop: 6 },
  input: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 12, fontSize: 14 },
  payChip: { flex: 1, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white, padding: 14, alignItems: 'center' },
  payActive: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  payText: { fontSize: 12, fontWeight: '600', color: COLORS.charcoal },
  btn: { backgroundColor: COLORS.charcoal, padding: 16, alignItems: 'center', marginTop: 8 },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
});
