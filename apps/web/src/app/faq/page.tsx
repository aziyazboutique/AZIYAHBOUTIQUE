const FAQS = [
  {
    q: 'How long does delivery take for Boutique Moments orders?',
    a: 'Ready-to-ship pieces dispatch within 24–48 hours and arrive across metro India within 3–5 business days.',
  },
  {
    q: 'Do you offer Cash on Delivery as well as Online Payments?',
    a: 'Yes. You can check out securely via Razorpay (UPI, Cards, Netbanking) or select Cash on Delivery.',
  },
  {
    q: 'Can I book custom tailoring or bridal trousseau styling?',
    a: 'Yes, visit our Atelier Booking page to reserve an in-person or virtual styling consultation.',
  },
  {
    q: 'What is your return & exchange policy?',
    a: 'Unworn garments with original tags and muslin packaging may be exchanged or returned within 14 days of delivery.',
  },
];

export default function FaqPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
      <div className="border-b border-borderWarm pb-6">
        <p className="text-xs uppercase tracking-[0.22em] text-champagne">Client Guide</p>
        <h1 className="font-serif text-4xl mt-1">Frequently Asked Questions</h1>
      </div>
      <div className="space-y-4">
        {FAQS.map((item) => (
          <div key={item.q} className="bg-white border border-borderWarm p-6 space-y-2">
            <h2 className="font-serif text-lg">{item.q}</h2>
            <p className="text-sm text-muted leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
