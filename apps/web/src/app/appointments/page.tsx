'use client';

import { BookingType, formatDate } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function AppointmentsPage() {
  const queryClient = useQueryClient();
  const { user } = useAppStore();

  const [form, setForm] = useState({
    type: BookingType.STYLING_CONSULTATION,
    customerName: user ? `${user.firstName} ${user.lastName}` : '',
    customerEmail: user?.email || '',
    customerPhone: user?.phone || '',
    preferredDate: '',
    garmentCategory: 'Bridal Sarees / Custom Bandhgala',
    measurementsNotes: '',
    customizationNotes: '',
  });
  const [confirmation, setConfirmation] = useState('');

  const { data: myBookings } = useQuery({
    queryKey: ['my-bookings', user?.id],
    queryFn: () => api.getMyBookings(),
    enabled: Boolean(user),
  });

  const bookingMutation = useMutation({
    mutationFn: () => api.createBooking(form),
    onSuccess: (created) => {
      setConfirmation(
        `Appointment request ${created.bookingNumber} received. Our atelier director will confirm your slot shortly.`,
      );
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setConfirmation('');
    bookingMutation.mutate();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-12 gap-12">
      <div className="lg:col-span-7 space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-champagne">Private Atelier</p>
          <h1 className="font-serif text-3xl sm:text-4xl mt-1">
            Book an Appointment or Bespoke Enquiry
          </h1>
          <p className="text-sm text-muted mt-2">
            Reserve a personal consultation at our Kala Ghoda flagship or connect virtually with our bespoke tailors.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-borderWarm p-6 sm:p-8 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                Consultation Type
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as BookingType })}
                className="w-full border border-borderWarm px-3 py-2.5 text-sm bg-white"
              >
                <option value={BookingType.STYLING_CONSULTATION}>Styling Consultation</option>
                <option value={BookingType.BESPOKE_TAILORING}>Bespoke Tailoring</option>
                <option value={BookingType.BRIDAL_TROUSSEAU}>Bridal Trousseau</option>
                <option value={BookingType.ALTERATION}>Precision Alteration</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                Preferred Date &amp; Time
              </label>
              <input
                type="datetime-local"
                required
                value={form.preferredDate}
                onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                className="w-full border border-borderWarm px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                Full Name
              </label>
              <input
                required
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="w-full border border-borderWarm px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                className="w-full border border-borderWarm px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                Phone / WhatsApp
              </label>
              <input
                required
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                className="w-full border border-borderWarm px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                Garment Focus
              </label>
              <input
                value={form.garmentCategory}
                onChange={(e) => setForm({ ...form, garmentCategory: e.target.value })}
                className="w-full border border-borderWarm px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1">
              Measurements / Sizing Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={form.measurementsNotes}
              onChange={(e) => setForm({ ...form, measurementsNotes: e.target.value })}
              className="w-full border border-borderWarm px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1">
              Design &amp; Customization Preferences
            </label>
            <textarea
              rows={3}
              value={form.customizationNotes}
              onChange={(e) => setForm({ ...form, customizationNotes: e.target.value })}
              placeholder="Color palette, fabric drape, embroidery inspirations, event date..."
              className="w-full border border-borderWarm px-3 py-2 text-sm"
            />
          </div>

          {confirmation && (
            <div className="bg-green-50 border border-green-200 p-4 text-xs text-green-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{confirmation}</span>
            </div>
          )}

          <button type="submit" disabled={bookingMutation.isPending} className="btn-primary w-full">
            {bookingMutation.isPending ? 'Submitting...' : 'Request Atelier Appointment'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 space-y-6">
        <div className="bg-beige/60 border border-borderWarm p-6 space-y-4">
          <Calendar className="w-6 h-6 text-champagne" />
          <h2 className="font-serif text-2xl">The Boutique Moments Experience</h2>
          <ul className="text-sm text-muted space-y-2.5">
            <li>• Dedicated master tailor &amp; senior stylist consultation</li>
            <li>• Custom dyeing, zari detailing, and monogramming</li>
            <li>• Made-to-measure delivery across India &amp; worldwide</li>
          </ul>
        </div>

        {user && myBookings && myBookings.length > 0 && (
          <div className="bg-white border border-borderWarm p-6 space-y-4">
            <h3 className="font-serif text-xl">Your Booking Requests</h3>
            <div className="space-y-3">
              {myBookings.map((b) => (
                <div key={b.id} className="border border-borderWarm p-3 text-xs space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>{b.bookingNumber}</span>
                    <span className="text-champagne uppercase">{b.status}</span>
                  </div>
                  <p className="text-muted">
                    {b.type.replace(/_/g, ' ')} · Requested {formatDate(b.preferredDate)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
