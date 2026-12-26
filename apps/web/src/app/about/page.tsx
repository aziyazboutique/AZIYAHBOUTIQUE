export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
      <div className="border-b border-borderWarm pb-6">
        <p className="text-xs uppercase tracking-[0.22em] text-champagne">Our Heritage</p>
        <h1 className="font-serif text-4xl mt-1">About Aziyah Boutique</h1>
      </div>
      <p className="text-base text-muted leading-relaxed">
        Born from a devotion to quiet architectural luxury and heirloom Indian textiles,{' '}
        <strong>Aziyah Boutique</strong> presents <em>Boutique Moments</em>—a curated wardrobe uniting handwoven Banarasi Katan silks, crisp Belgian linens, tailored Bandhgalas, and contemporary gender-fluid essentials.
      </p>
      <p className="text-base text-muted leading-relaxed">
        Every garment is produced in small batches with traceable artisan clusters across Varanasi, Chanderi, and Mumbai, finished in our Kala Ghoda atelier for enduring fit and understated poise.
      </p>
    </div>
  );
}
