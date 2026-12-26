import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function AccountTabScreen() {
  const {
    user,
    locale,
    clearAuth,
    biometricEnabled,
    setBiometricEnabled,
    setAuth,
    accessToken,
    refreshToken,
  } = useMobileStore();
  const [uploading, setUploading] = useState(false);

  const pickAvatar = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (res.canceled || !res.assets[0]) return;
    setUploading(true);
    try {
      const uploaded = await mobileApi.uploadAvatar(res.assets[0].uri);
      const updatedUser = await mobileApi.updateProfile({ avatarUrl: uploaded.url });
      if (accessToken && refreshToken) {
        setAuth(updatedUser, accessToken, refreshToken);
      }
    } finally {
      setUploading(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.name}>Aziyah Patron</Text>
        <Pressable style={styles.btn} onPress={() => router.push('/(auth)/login')}>
          <Text style={styles.btnText}>SIGN IN OR REGISTER</Text>
        </Pressable>
        <Pressable style={styles.outlineBtn} onPress={() => router.push('/language')}>
          <Text style={styles.outlineText}>LANGUAGE ({locale.toUpperCase()})</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <View style={styles.profileCard}>
        <Pressable onPress={pickAvatar} style={styles.avatarBox}>
          {user.avatarUrl ? (
            <Image source={{ uri: user.avatarUrl }} style={styles.avatarImg} />
          ) : (
            <Text style={styles.initials}>
              {user.firstName[0]}
              {user.lastName[0]}
            </Text>
          )}
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>
            {user.firstName} {user.lastName}
          </Text>
          <Text style={styles.email}>{user.email}</Text>
          <Text style={styles.uploadHint}>
            {uploading ? 'Uploading photo...' : 'Tap photo to update avatar'}
          </Text>
        </View>
      </View>

      {[
        { label: `Language (${locale.toUpperCase()})`, route: '/language' },
        { label: 'My Orders & Tracking', route: '/orders' },
        { label: 'Saved Delivery Addresses', route: '/addresses' },
        { label: 'Notifications', route: '/notifications' },
        { label: 'Atelier Appointment Booking', route: '/appointments' },
        { label: 'Concierge Support', route: '/support' },
      ].map((item) => (
        <Pressable key={item.route} onPress={() => router.push(item.route as never)} style={styles.menuRow}>
          <Text style={styles.menuText}>{item.label}</Text>
          <Text style={{ color: COLORS.champagne }}>→</Text>
        </Pressable>
      ))}

      <View style={styles.menuRow}>
        <Text style={styles.menuText}>Biometric Quick Unlock</Text>
        <Switch value={biometricEnabled} onValueChange={setBiometricEnabled} />
      </View>

      <Pressable
        style={[styles.btn, { backgroundColor: COLORS.danger, marginTop: 10 }]}
        onPress={() => {
          clearAuth();
          router.replace('/(auth)/login');
        }}
      >
        <Text style={styles.btnText}>SIGN OUT</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  center: { flex: 1, backgroundColor: COLORS.ivory, justifyContent: 'center', alignItems: 'center', gap: 14, padding: 24 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 16 },
  avatarBox: { width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.beige, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImg: { width: 64, height: 64 },
  initials: { fontSize: 20, fontWeight: '700', color: COLORS.charcoal },
  name: { fontSize: 20, fontWeight: '600', color: COLORS.charcoal },
  email: { fontSize: 12, color: COLORS.muted },
  uploadHint: { fontSize: 11, color: COLORS.champagne, marginTop: 4 },
  menuRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 16 },
  menuText: { fontSize: 14, color: COLORS.charcoal, fontWeight: '500' },
  btn: { backgroundColor: COLORS.charcoal, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center' },
  btnText: { color: COLORS.ivory, fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
  outlineBtn: { borderWidth: 1, borderColor: COLORS.charcoal, paddingVertical: 12, paddingHorizontal: 20 },
  outlineText: { color: COLORS.charcoal, fontSize: 11, letterSpacing: 1.4 },
});
