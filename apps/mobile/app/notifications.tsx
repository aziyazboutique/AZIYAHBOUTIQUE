import { formatDate } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileApi } from '@/lib/api';
import { COLORS } from '@/lib/theme';

export default function MobileNotificationsScreen() {
  const queryClient = useQueryClient();
  const { data: items } = useQuery({
    queryKey: ['mobile-notifications'],
    queryFn: () => mobileApi.getNotifications(),
  });

  const markRead = useMutation({
    mutationFn: (id: string) => mobileApi.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mobile-notifications'] }),
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 10 }}>
      {(items ?? []).map((n) => (
        <Pressable
          key={n.id}
          onPress={() => markRead.mutate(n.id)}
          style={[styles.card, !n.isRead && { borderColor: COLORS.champagne }]}
        >
          <Text style={styles.title}>{n.title}</Text>
          <Text style={styles.msg}>{n.message}</Text>
          <Text style={styles.date}>{formatDate(n.createdAt)}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.ivory },
  card: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, padding: 14, gap: 4 },
  title: { fontSize: 14, fontWeight: '600', color: COLORS.charcoal },
  msg: { fontSize: 13, color: COLORS.muted },
  date: { fontSize: 11, color: COLORS.champagne },
});
