'use client';

import { CouponType, formatCurrency, formatDate } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { adminApi, ADMIN_API_ORIGIN } from '@/lib/admin-api';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';

export default function AdminMarketingPage() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [type, setType] = useState<CouponType>(CouponType.PERCENTAGE);
  const [value, setValue] = useState(15);
  const [minOrderAmount, setMinOrderAmount] = useState(3000);

  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerImage, setBannerImage] = useState(`${ADMIN_API_ORIGIN}/catalog/hero-boutique-moments.png`);

  const { data: coupons } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () => adminApi.getCoupons(),
  });
  const { data: banners } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: () => adminApi.getBanners(),
  });
  const { data: subscribers } = useQuery({
    queryKey: ['admin-newsletter'],
    queryFn: () => adminApi.getNewsletter(),
  });

  const createCoupon = useMutation({
    mutationFn: () =>
      adminApi.createCoupon({
        code,
        type,
        value: Number(value),
        minOrderAmount: Number(minOrderAmount),
      }),
    onSuccess: () => {
      setCode('');
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    },
  });

  const deleteCoupon = useMutation({
    mutationFn: (id: string) => adminApi.deleteCoupon(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-coupons'] }),
  });

  const createBanner = useMutation({
    mutationFn: () =>
      adminApi.createBanner({
        title: bannerTitle,
        imageUrl: bannerImage,
        placement: 'HOME_PROMO',
      }),
    onSuccess: () => {
      setBannerTitle('');
      queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
    },
  });

  const deleteBanner = useMutation({
    mutationFn: (id: string) => adminApi.deleteBanner(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-banners'] }),
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Campaigns &amp; Offers</p>
        <h1 className="font-serif text-3xl">Marketing Management</h1>
      </div>

      {/* Coupons */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4 space-y-4">
          <h2 className="font-serif text-xl">Create Discount Coupon</h2>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              createCoupon.mutate();
            }}
            className="space-y-3"
          >
            <Input
              required
              placeholder="Code (e.g., FESTIVE15)"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as CouponType)}
              className="w-full border border-borderWarm px-3 py-2 text-sm bg-white"
            >
              <option value={CouponType.PERCENTAGE}>Percentage (%)</option>
              <option value={CouponType.FIXED}>Fixed Amount (₹)</option>
            </select>
            <Input
              type="number"
              required
              placeholder="Value"
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
            />
            <Input
              type="number"
              placeholder="Min Order Amount"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(Number(e.target.value))}
            />
            <Button type="submit" className="w-full">
              Create Coupon
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-8 space-y-3">
          <h2 className="font-serif text-xl">Active Coupons</h2>
          <div className="space-y-2">
            {(coupons ?? []).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between border border-borderWarm p-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-sm mr-2">{c.code}</span>
                  <Badge tone={c.isActive ? 'success' : 'neutral'}>
                    {c.type === 'PERCENTAGE' ? `${c.value}% OFF` : `${formatCurrency(c.value)} OFF`}
                  </Badge>
                  <p className="text-muted mt-1">
                    Used {c.usedCount} times {c.minOrderAmount ? `· Min ${formatCurrency(c.minOrderAmount)}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCoupon.mutate(c.id)}
                  className="text-muted hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Promotional Banners & Newsletter */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h2 className="font-serif text-xl">Campaign Banners</h2>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              createBanner.mutate();
            }}
            className="flex gap-2"
          >
            <Input
              required
              placeholder="Banner Headline"
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
            />
            <Button type="submit">Add</Button>
          </form>
          <div className="space-y-2">
            {(banners ?? []).map((b) => (
              <div key={b.id} className="flex justify-between items-center border border-borderWarm p-3 text-xs">
                <div>
                  <p className="font-medium">{b.title}</p>
                  <p className="text-muted">{b.placement}</p>
                </div>
                <button type="button" onClick={() => deleteBanner.mutate(b.id)} className="text-red-700">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-serif text-xl">
            Newsletter Subscribers ({subscribers?.length ?? 0})
          </h2>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {(subscribers ?? []).map((s) => (
              <div key={s.id} className="flex justify-between border-b border-borderWarm/60 py-2 text-xs">
                <span>{s.email}</span>
                <span className="text-muted">{formatDate(s.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Multilingual Announcement Bar Manager */}
      <AnnouncementManager />
    </div>
  );
}

function AnnouncementManager() {
  const queryClient = useQueryClient();
  const [enText, setEnText] = useState(
    'Complimentary shipping on eligible orders | Discover the new collection · Use code BOUTIQUE10',
  );
  const [taText, setTaText] = useState(
    'தகுதியான ஆர்டர்களுக்கு இலவச டெலிவரி | புதிய தொகுப்பைக் காண்க · BOUTIQUE10',
  );
  const [hiText, setHiText] = useState(
    'योग्य ऑर्डर पर निःशुल्क डिलीवरी | नया कलेक्शन देखें · कोड: BOUTIQUE10',
  );
  const [linkUrl, setLinkUrl] = useState('/new-arrivals');
  const [enabled, setEnabled] = useState(true);
  const [saved, setSaved] = useState('');

  const saveMutation = useMutation({
    mutationFn: () =>
      adminApi.updateSetting('announcement_bar', {
        enabled,
        linkUrl,
        text: { en: enText, ta: taText, hi: hiText },
      }),
    onSuccess: () => {
      setSaved('Announcement bar updated for EN / TA / HI.');
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
    },
  });

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-xl">Storefront Announcement Bar (Multilingual)</h2>
        <label className="text-xs flex items-center gap-2">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          Enabled
        </label>
      </div>
      <div className="grid md:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block uppercase text-muted mb-1">English (EN)</label>
          <Input value={enText} onChange={(e) => setEnText(e.target.value)} />
        </div>
        <div>
          <label className="block uppercase text-muted mb-1">Tamil (தமிழ்)</label>
          <Input value={taText} onChange={(e) => setTaText(e.target.value)} />
        </div>
        <div>
          <label className="block uppercase text-muted mb-1">Hindi (हिन्दी)</label>
          <Input value={hiText} onChange={(e) => setHiText(e.target.value)} />
        </div>
        <div>
          <label className="block uppercase text-muted mb-1">Promo Target Path</label>
          <Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
        </div>
      </div>
      {saved && <p className="text-xs text-emerald-700">{saved}</p>}
      <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
        Save Announcement Bar
      </Button>
    </Card>
  );
}
