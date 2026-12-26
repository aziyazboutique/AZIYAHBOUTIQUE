import * as LocalAuthentication from 'expo-local-authentication';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';
import { useMobileStore } from '@/store/useMobileStore';

export default function MobileLoginScreen() {
  const { setAuth, biometricEnabled } = useMobileStore();
  const [email, setEmail] = useState('customer@aziyahboutique.com');
  const [password, setPassword] = useState('Customer@12345');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await mobileApi.login(email, password);
      setAuth(res.user, res.tokens.accessToken, res.tokens.refreshToken);
      router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometric = async () => {
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!enrolled) {
      setError('No biometric credentials enrolled on this device');
      return;
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Aziyah Boutique',
    });
    if (result.success) {
      router.replace('/(tabs)');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>PATRON ACCESS</Text>
      <Text style={styles.heading}>Welcome Back</Text>

      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="Email"
        style={styles.input}
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="Password"
        style={styles.input}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={styles.button} onPress={handleLogin} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'SIGNING IN...' : 'SIGN IN'}</Text>
      </Pressable>

      {biometricEnabled && (
        <Pressable style={styles.outlineButton} onPress={handleBiometric}>
          <Text style={styles.outlineText}>UNLOCK WITH BIOMETRICS</Text>
        </Pressable>
      )}

      <Link href="/(auth)/register" style={styles.link}>
        New patron? Create an account
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory, padding: 24, gap: 14, justifyContent: 'center' },
  eyebrow: { fontSize: 11, letterSpacing: 2.5, color: COLORS.champagne, fontWeight: '600' },
  heading: { fontSize: 28, color: COLORS.charcoal, fontWeight: '600', marginBottom: 8 },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    fontSize: 15,
  },
  error: { color: COLORS.danger, fontSize: 13 },
  button: { backgroundColor: COLORS.charcoal, padding: 15, alignItems: 'center' },
  buttonText: { color: COLORS.ivory, fontSize: 13, letterSpacing: 1.5, fontWeight: '600' },
  outlineButton: { borderWidth: 1, borderColor: COLORS.charcoal, padding: 14, alignItems: 'center' },
  outlineText: { color: COLORS.charcoal, fontSize: 12, letterSpacing: 1.2 },
  link: { textAlign: 'center', color: COLORS.muted, marginTop: 8, textDecorationLine: 'underline' },
});
