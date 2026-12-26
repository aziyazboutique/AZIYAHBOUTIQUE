'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import { Button, Card, Input } from '@/components/ui/primitives';
import { useAdminStore } from '@/store/useAdminStore';

export default function AdminLoginPage() {
  const router = useRouter();
  const { setAuth } = useAdminStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminApi.login(email, password);
      if (res.user.role !== 'ADMIN' && res.user.role !== 'MANAGER') {
        throw new Error('Only Admin or Manager roles can access the Boutique Console');
      }
      setAuth(res.user, res.tokens.accessToken, res.tokens.refreshToken);
      router.push('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.24em] text-champagne">Aziyah Boutique</p>
          <h1 className="font-serif text-3xl text-charcoal">Boutique Admin Console</h1>
          <p className="text-xs text-muted">Centralized Commerce &amp; Atelier Operations</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1">
              Admin Email
            </label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1">
              Password
            </label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <p className="text-xs text-red-700 bg-red-50 p-2.5">{error}</p>}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing In...' : 'Enter Console'}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              setEmail('admin@aziyahboutique.com');
              setPassword('Admin@12345');
            }}
          >
            Fill Demo Admin Credentials
          </Button>
        </form>
      </Card>
    </div>
  );
}
