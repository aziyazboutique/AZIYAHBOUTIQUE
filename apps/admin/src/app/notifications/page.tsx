'use client';

import { formatDate } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';

export default function AdminNotificationsPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [linkUrl, setLinkUrl] = useState('/new-arrivals');
  const [statusMsg, setStatusMsg] = useState('');

  const { data: items } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: () => adminApi.getNotifications(),
  });

  const broadcastMutation = useMutation({
    mutationFn: () =>
      adminApi.broadcastNotification({ title, message, type: 'PROMO', linkUrl }),
    onSuccess: (res) => {
      setTitle('');
      setMessage('');
      setStatusMsg(`Broadcast sent to ${res.sentCount} active user(s).`);
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    broadcastMutation.mutate();
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Patron Outreach</p>
        <h1 className="font-serif text-3xl">Notifications Center</h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 space-y-4 h-fit">
          <h2 className="font-serif text-xl">Broadcast Notification</h2>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input
              required
              placeholder="Headline (e.g. Boutique Moments Festive Drop)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              required
              rows={3}
              placeholder="Message to patrons..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full border border-borderWarm px-3 py-2 text-sm"
            />
            <Input
              placeholder="Link path (e.g. /new-arrivals)"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
            />
            {statusMsg && <p className="text-xs text-emerald-700">{statusMsg}</p>}
            <Button type="submit" disabled={broadcastMutation.isPending} className="w-full">
              {broadcastMutation.isPending ? 'Sending...' : 'Send Broadcast'}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-xl">Recent Dispatches</h2>
          <div className="divide-y divide-borderWarm max-h-[480px] overflow-y-auto text-xs">
            {(items ?? []).map((n) => (
              <div key={n.id} className="py-3 flex justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="gold">{n.type}</Badge>
                    <span className="font-medium text-charcoal">{n.title}</span>
                  </div>
                  <p className="text-muted mt-1">{n.message}</p>
                  <p className="text-muted/80 mt-0.5">To: {n.user.email}</p>
                </div>
                <span className="text-muted shrink-0">{formatDate(n.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
