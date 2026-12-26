import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';

export default function MobileAddressesScreen() {
  const queryClient = useQueryClient();
  const { data: me } = useQuery({ queryKey: ['mobile-me'], queryFn: () => mobileApi.getMe() });
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const addMutation = useMutation({
    mutationFn: () =>
      mobileApi.createAddress({
        label: 'Home',
        fullName: `${me?.firstName || 'Patron'} ${me?.lastName || ''}`.trim(),
        phone: me?.phone || '+91 98765 43210',
        line1,
        city,
        state,
        postalCode,
        country: 'India',
        isDefault: true,
      }),
    onSuccess: () => {
      setLine1('');
      setCity('');
      setState('');
      setPostalCode('');
      queryClient.invalidateQueries({ queryKey: ['mobile-me'] });
    },
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <View style={styles.card}>
        <Text style={styles.heading}>Add New Address</Text>
        <TextInput placeholder="Street Address" value={line1} onChangeText={setLine1} style={styles.input} />
        <TextInput placeholder="City" value={city} onChangeText={setCity} style={styles.input} />
        <TextInput placeholder="State" value={state} onChangeText={setState} style={styles.input} />
        <TextInput placeholder="Postal Code" value={postalCode} onChangeText={setPostalCode} style={styles.input} />
        <Pressable style={styles.btn} onPress={() => addMutation.mutate()}>
          <Text style={styles.btnText}>SAVE ADDRESS</Text>
        </Pressable>
      </View>

      {(me?.addresses ?? []).map((a) => (
        <View key={a.id} style={styles.card}>
          <Text style={styles.heading}>{a.label}</Text>
          <Text style={{ color: COLORS.charcoal }}>{a.fullName}</Text>
          <Text style={{ color: COLORS.muted, fontSize: 12 }}>
            {a.line1}, {a.city}, {a.state} {a.postalCode}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  card: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 10 },
  heading: { fontSize: 16, fontWeight: '600', color: COLORS.charcoal },
  input: { borderWidth: 1, borderColor: COLORS.border, padding: 11, fontSize: 14 },
  btn: { backgroundColor: COLORS.charcoal, padding: 14, alignItems: 'center' },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.4, fontWeight: '600' },
});
