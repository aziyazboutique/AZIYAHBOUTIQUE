import { BookingType } from '@aziyah/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function MobileAppointmentsScreen() {
  const user = useMobileStore((s) => s.user);
  const [name, setName] = useState(user ? `${user.firstName} ${user.lastName}` : '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      mobileApi.createBooking({
        type: BookingType.STYLING_CONSULTATION,
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        preferredDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        customizationNotes: notes,
      }),
    onSuccess: (b) => setConfirmation(`Booking ${b.bookingNumber} submitted to our Atelier!`),
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <Text style={styles.heading}>Private Atelier Appointment</Text>
      <TextInput placeholder="Full Name" value={name} onChangeText={setName} style={styles.input} />
      <TextInput placeholder="Email" value={email} onChangeText={setEmail} style={styles.input} />
      <TextInput placeholder="Phone" value={phone} onChangeText={setPhone} style={styles.input} />
      <TextInput
        placeholder="Styling or tailoring preferences..."
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={4}
        style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
      />
      {confirmation ? <Text style={{ color: COLORS.success }}>{confirmation}</Text> : null}
      <Pressable style={styles.btn} onPress={() => mutation.mutate()}>
        <Text style={styles.btnText}>REQUEST APPOINTMENT</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  heading: { fontSize: 22, fontWeight: '600', color: COLORS.charcoal },
  input: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 12, fontSize: 14 },
  btn: { backgroundColor: COLORS.charcoal, padding: 15, alignItems: 'center' },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
});
