export default function ContactPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
      <div className="border-b border-borderWarm pb-6">
        <p className="text-xs uppercase tracking-[0.22em] text-champagne">Client Concierge</p>
        <h1 className="font-serif text-4xl mt-1">Contact Us</h1>
      </div>
      <div className="grid sm:grid-cols-2 gap-8 bg-white border border-borderWarm p-8 text-sm">
        <div className="space-y-3">
          <h2 className="font-serif text-xl">Flagship Atelier</h2>
          <p className="text-muted">14 Kala Ghoda Heritage Lane, Fort, Mumbai 400001</p>
          <p className="text-muted">Tuesday – Sunday: 11:00 AM – 8:00 PM IST</p>
        </div>
        <div className="space-y-3">
          <h2 className="font-serif text-xl">Direct Concierge</h2>
          <p className="text-muted">Email: concierge@aziyahboutique.com</p>
          <p className="text-muted">Phone / WhatsApp: +91 98765 43210</p>
        </div>
      </div>
    </div>
  );
}
