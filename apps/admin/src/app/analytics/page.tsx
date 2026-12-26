'use client';

import { formatCurrency } from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '@/lib/admin-api';
import { Card } from '@/components/ui/primitives';

export default function AdminAnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => adminApi.getAnalytics(),
  });

  if (isLoading || !data) {
    return <div className="h-96 bg-white border border-borderWarm animate-pulse" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Business Intelligence</p>
        <h1 className="font-serif text-3xl">Sales &amp; Category Analytics</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs uppercase text-muted">Net Revenue</p>
          <p className="font-serif text-2xl mt-1">{formatCurrency(data.summary.totalRevenue)}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase text-muted">Average Order Value</p>
          <p className="font-serif text-2xl mt-1">{formatCurrency(data.summary.averageOrderValue)}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase text-muted">Customer Retention</p>
          <p className="font-serif text-2xl mt-1">{data.summary.retentionRate}%</p>
        </Card>
        <Card>
          <p className="text-xs uppercase text-muted">Cancellation Rate</p>
          <p className="font-serif text-2xl mt-1">{data.summary.cancellationRate}%</p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h2 className="font-serif text-xl">Monthly Revenue</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3DACB" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#1C1C1C" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-serif text-xl">Category Revenue Performance</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3DACB" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#C6A76B" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
