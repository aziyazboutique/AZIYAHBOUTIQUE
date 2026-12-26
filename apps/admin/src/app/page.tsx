'use client';

import { formatCurrency, formatDate } from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, IndianRupee, Package, ShoppingBag, Users } from 'lucide-react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '@/lib/admin-api';
import { Badge, Card } from '@/components/ui/primitives';

export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminApi.getDashboard(),
  });

  if (isLoading || !data) {
    return <div className="h-96 bg-white border border-borderWarm animate-pulse" />;
  }

  const statCards = [
    { label: 'Total Revenue', value: formatCurrency(data.kpis.totalRevenue), icon: IndianRupee },
    { label: 'Total Orders', value: String(data.kpis.totalOrders), icon: ShoppingBag },
    { label: 'Pending Orders', value: String(data.kpis.pendingOrders), icon: ShoppingBag },
    { label: 'Customers', value: String(data.kpis.totalCustomers), icon: Users },
    { label: 'Catalog Products', value: String(data.kpis.totalProducts), icon: Package },
    { label: 'Low Stock Alerts', value: String(data.kpis.lowStockCount), icon: AlertTriangle },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Atelier Performance</p>
        <h1 className="font-serif text-3xl text-charcoal mt-1">Dashboard Overview</h1>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="space-y-2">
              <div className="flex items-center justify-between text-muted">
                <span className="text-[11px] uppercase tracking-wider">{s.label}</span>
                <Icon className="w-4 h-4 text-champagne" />
              </div>
              <p className="font-serif text-2xl text-charcoal">{s.value}</p>
            </Card>
          );
        })}
      </div>

      {/* Charts + Best Sellers */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl">7-Day Revenue Trend</h2>
            <Link href="/analytics" className="text-xs uppercase tracking-wider text-champagne hover:underline">
              Full BI Report →
            </Link>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3DACB" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#1C1C1C"
                  fill="#C6A76B"
                  fillOpacity={0.35}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4 space-y-4">
          <h2 className="font-serif text-xl">Best-Selling Pieces</h2>
          <div className="space-y-3">
            {data.bestSellingProducts.length === 0 ? (
              <p className="text-xs text-muted">No sales recorded yet.</p>
            ) : (
              data.bestSellingProducts.map((p) => (
                <div
                  key={p.productId}
                  className="flex items-center justify-between border-b border-borderWarm/60 pb-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium line-clamp-1">{p.name}</p>
                    <p className="text-xs text-muted">{p.unitsSold} units sold</p>
                  </div>
                  <span className="font-medium">{formatCurrency(p.revenue)}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Low Stock + Recent Orders */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl">Low Stock Alerts</h2>
            <Link href="/inventory" className="text-xs uppercase tracking-wider text-champagne hover:underline">
              Restock →
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.lowStockProducts.length === 0 ? (
              <p className="text-xs text-muted">All variants are comfortably stocked.</p>
            ) : (
              data.lowStockProducts.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-center justify-between p-3 bg-ivory border border-borderWarm text-xs"
                >
                  <div>
                    <p className="font-medium text-charcoal">{item.productName}</p>
                    <p className="text-muted">
                      {item.sku} · {item.size} / {item.color}
                    </p>
                  </div>
                  <Badge tone={item.stock === 0 ? 'danger' : 'warning'}>
                    {item.stock} left
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl">Recent Transactions</h2>
            <Link href="/orders" className="text-xs uppercase tracking-wider text-champagne hover:underline">
              Manage Orders →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-borderWarm text-muted uppercase tracking-wider">
                  <th className="py-2">Order</th>
                  <th className="py-2">Date</th>
                  <th className="py-2">Payment</th>
                  <th className="py-2">Status</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderWarm/50">
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 font-medium">{order.orderNumber}</td>
                    <td className="py-3 text-muted">{formatDate(order.createdAt)}</td>
                    <td className="py-3">
                      {order.paymentMethod} ({order.paymentStatus})
                    </td>
                    <td className="py-3">
                      <Badge tone={order.status === 'CANCELLED' ? 'danger' : 'gold'}>
                        {order.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right font-medium">
                      {formatCurrency(order.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
