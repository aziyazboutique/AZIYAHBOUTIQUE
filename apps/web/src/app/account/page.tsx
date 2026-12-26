'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function AccountPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, clearAuth } = useAppStore();

  const { data: profile } = useQuery({
    queryKey: ['me'],
    queryFn: () => api.getMe(),
    enabled: Boolean(user),
  });

  const [newAddress, setNewAddress] = useState({
    label: 'Residence',
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false,
  });
  const [showAddForm, setShowAddForm] = useState(false);

  const createAddr = useMutation({
    mutationFn: () => api.createAddress(newAddress),
    onSuccess: () => {
      setShowAddForm(false);
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });

  const deleteAddr = useMutation({
    mutationFn: (id: string) => api.deleteAddress(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
  });

  const handleLogout = async () => {
    await api.logout().catch(() => undefined);
    clearAuth();
    queryClient.clear();
    router.push('/');
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <User className="w-10 h-10 mx-auto text-champagne" />
        <h1 className="font-serif text-3xl">My Patron Account</h1>
        <p className="text-sm text-muted">Sign in to manage addresses, orders, and styling bookings.</p>
        <Link href="/auth/login" className="btn-primary">
          Sign In
        </Link>
      </div>
    );
  }

  const handleAddressSubmit = (e: FormEvent) => {
    e.preventDefault();
    createAddr.mutate();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-borderWarm pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-champagne">Patron Profile</p>
          <h1 className="font-serif text-3xl sm:text-4xl mt-1">
            Welcome, {profile?.firstName || user.firstName} {profile?.lastName || user.lastName}
          </h1>
          <p className="text-sm text-muted mt-1">{user.email}</p>
        </div>

        <div className="flex gap-3">
          <Link href="/orders" className="btn-outline gap-2">
            <Package className="w-4 h-4" /> My Orders
          </Link>
          <button type="button" onClick={handleLogout} className="btn-primary gap-2">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Saved Addresses */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl flex items-center gap-2">
            <MapPin className="w-5 h-5 text-champagne" /> Delivery Addresses
          </h2>
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="btn-outline py-2 px-4 text-xs gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Address
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleAddressSubmit} className="bg-white border border-borderWarm p-6 space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <input
                required
                placeholder="Label (Home / Office)"
                value={newAddress.label}
                onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                className="border border-borderWarm px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Recipient Full Name"
                value={newAddress.fullName}
                onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                className="border border-borderWarm px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Phone"
                value={newAddress.phone}
                onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                className="border border-borderWarm px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Street Address"
                value={newAddress.line1}
                onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                className="sm:col-span-2 border border-borderWarm px-3 py-2 text-sm"
              />
              <input
                placeholder="Landmark"
                value={newAddress.line2}
                onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })}
                className="border border-borderWarm px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="City"
                value={newAddress.city}
                onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                className="border border-borderWarm px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="State"
                value={newAddress.state}
                onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                className="border border-borderWarm px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Postal Code"
                value={newAddress.postalCode}
                onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                className="border border-borderWarm px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" disabled={createAddr.isPending} className="btn-primary">
              {createAddr.isPending ? 'Saving...' : 'Save Address'}
            </button>
          </form>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(profile?.addresses ?? []).map((addr) => (
            <div key={addr.id} className="bg-white border border-borderWarm p-5 space-y-2 relative">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider font-semibold text-champagne">
                  {addr.label} {addr.isDefault ? '· Default' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => deleteAddr.mutate(addr.id)}
                  className="text-muted hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="font-medium text-sm">{addr.fullName}</p>
              <p className="text-xs text-muted">
                {addr.line1}
                {addr.line2 ? `, ${addr.line2}` : ''}
                <br />
                {addr.city}, {addr.state} {addr.postalCode}
              </p>
              <p className="text-xs text-charcoal">{addr.phone}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
