'use client';

import { formatDate } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/admin-api';
import { Badge, Button, Card } from '@/components/ui/primitives';

export default function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const { data: reviews } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () => adminApi.getReviews(),
  });

  const moderateMutation = useMutation({
    mutationFn: ({ id, isApproved }: { id: string; isApproved: boolean }) =>
      adminApi.moderateReview(id, isApproved),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-reviews'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Patron Feedback</p>
        <h1 className="font-serif text-3xl">Reviews &amp; Testimonials</h1>
      </div>

      <div className="space-y-4">
        {(reviews ?? []).map((r) => (
          <Card key={r.id} className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="text-champagne text-xs">{'★'.repeat(r.rating)}</span>
                <Badge tone={r.isApproved ? 'success' : 'warning'}>
                  {r.isApproved ? 'Published' : 'Hidden'}
                </Badge>
                {r.isVerifiedPurchase && <Badge tone="gold">Verified</Badge>}
              </div>
              <p className="font-serif text-base">
                {r.product.name} — {r.title || 'Patron Review'}
              </p>
              <p className="text-xs text-muted">{r.comment}</p>
              <p className="text-[11px] text-charcoal/70">
                By {r.user.firstName} {r.user.lastName} · {formatDate(r.createdAt)}
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => moderateMutation.mutate({ id: r.id, isApproved: !r.isApproved })}
            >
              {r.isApproved ? 'Hide Review' : 'Approve Review'}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
