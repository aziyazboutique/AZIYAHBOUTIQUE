'use client';

import { formatDate } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import { Button, Card, Input } from '@/components/ui/primitives';

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => adminApi.getSettings(),
  });

  const { data: logs } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => adminApi.getAuditLogs(),
  });

  const [shippingFee, setShippingFee] = useState(250);
  const [freeThreshold, setFreeThreshold] = useState(5000);
  const [gstRate, setGstRate] = useState(12);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (settings?.shipping_config) {
      setShippingFee(Number(settings.shipping_config.standardShippingFee ?? 250));
      setFreeThreshold(Number(settings.shipping_config.freeShippingThreshold ?? 5000));
    }
    if (settings?.tax_config) {
      setGstRate(Number(settings.tax_config.gstRatePercent ?? 12));
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      await adminApi.updateSetting('shipping_config', {
        standardShippingFee: Number(shippingFee),
        freeShippingThreshold: Number(freeThreshold),
        codEnabled: true,
      });
      await adminApi.updateSetting('tax_config', {
        gstRatePercent: Number(gstRate),
        pricesIncludeTax: false,
      });
    },
    onSuccess: () => {
      setSavedMsg('Store settings saved.');
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">System Configuration</p>
        <h1 className="font-serif text-3xl">Store Settings &amp; Audit Logs</h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 space-y-4 h-fit">
          <h2 className="font-serif text-xl">Shipping, Tax &amp; Payment</h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block uppercase text-muted mb-1">
                Free Shipping Threshold (₹)
              </label>
              <Input
                type="number"
                value={freeThreshold}
                onChange={(e) => setFreeThreshold(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block uppercase text-muted mb-1">
                Standard Shipping Fee (₹)
              </label>
              <Input
                type="number"
                value={shippingFee}
                onChange={(e) => setShippingFee(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block uppercase text-muted mb-1">GST Tax Rate (%)</label>
              <Input
                type="number"
                value={gstRate}
                onChange={(e) => setGstRate(Number(e.target.value))}
              />
            </div>
            {savedMsg && <p className="text-emerald-700">{savedMsg}</p>}
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-xl">Admin Activity Audit Log</h2>
          <div className="divide-y divide-borderWarm max-h-[420px] overflow-y-auto text-xs">
            {(logs ?? []).map((log) => (
              <div key={log.id} className="py-2.5 flex justify-between gap-4">
                <div>
                  <span className="font-semibold text-charcoal">{log.action}</span>{' '}
                  <span className="text-muted">on {log.entityType}</span>
                  <p className="text-muted">{log.actorEmail || 'system'}</p>
                </div>
                <span className="text-muted shrink-0">{formatDate(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
