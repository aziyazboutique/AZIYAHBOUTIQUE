'use client';

import { BookingStatus, formatDate } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [dates, setDates] = useState<Record<string, string>>({});

  const { data: bookings } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => adminApi.getBookings(),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      status,
      assignedDate,
      adminNotes,
    }: {
      id: string;
      status: string;
      assignedDate?: string;
      adminNotes?: string;
    }) => adminApi.updateBooking(id, { status, assignedDate, adminNotes }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-bookings'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Private Atelier</p>
        <h1 className="font-serif text-3xl">Appointment &amp; Bespoke Enquiries</h1>
      </div>

      <div className="space-y-4">
        {(bookings ?? []).map((b) => (
          <Card key={b.id} className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-borderWarm pb-3">
              <div>
                <p className="font-serif text-xl">
                  {b.bookingNumber} · {b.customerName}
                </p>
                <p className="text-xs text-muted">
                  {b.type.replace(/_/g, ' ')} · {b.customerEmail} · {b.customerPhone}
                </p>
              </div>
              <Badge
                tone={
                  b.status === 'CONFIRMED'
                    ? 'success'
                    : b.status === 'REJECTED'
                      ? 'danger'
                      : 'gold'
                }
              >
                {b.status}
              </Badge>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-muted uppercase">Preferred Date</p>
                <p className="font-medium mt-0.5">{formatDate(b.preferredDate)}</p>
                {b.garmentCategory && (
                  <p className="mt-2">
                    <strong>Focus:</strong> {b.garmentCategory}
                  </p>
                )}
                {b.customizationNotes && (
                  <p className="mt-1 text-muted">{b.customizationNotes}</p>
                )}
              </div>

              <div className="space-y-2">
                <Input
                  type="datetime-local"
                  value={dates[b.id] ?? ''}
                  onChange={(e) => setDates({ ...dates, [b.id]: e.target.value })}
                />
                <Input
                  placeholder="Atelier director notes..."
                  value={notes[b.id] ?? b.adminNotes ?? ''}
                  onChange={(e) => setNotes({ ...notes, [b.id]: e.target.value })}
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    variant="gold"
                    onClick={() =>
                      updateMutation.mutate({
                        id: b.id,
                        status: BookingStatus.CONFIRMED,
                        assignedDate: dates[b.id] || undefined,
                        adminNotes: notes[b.id],
                      })
                    }
                  >
                    Accept &amp; Assign
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      updateMutation.mutate({
                        id: b.id,
                        status: BookingStatus.COMPLETED,
                        adminNotes: notes[b.id],
                      })
                    }
                  >
                    Complete
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() =>
                      updateMutation.mutate({
                        id: b.id,
                        status: BookingStatus.REJECTED,
                        adminNotes: notes[b.id],
                      })
                    }
                  >
                    Reject
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
