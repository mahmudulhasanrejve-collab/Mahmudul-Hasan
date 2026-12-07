import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function AboutPage() {
  const { navigate } = useStore();
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-14">
      <div className="space-y-4">
        <p className="text-xs uppercase tracking-[0.2em] text-[#B59A6A]">Maison ZORAVELLE</p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#202C25] text-balance">
          Beauty Begins With You.
        </h1>
        <p className="text-base sm:text-lg text-[#202C25]/80 leading-relaxed max-w-3xl">
          Born in Dhaka with an international luxury editorial sensibility, ZORAVELLE celebrates unhurried daily self-care crafted around the warmth and humidity of Bangladesh.
        </p>
      </div>

      <div className="aspect-[16/9] overflow-hidden border border-[#202C25]/10">
        <img
          src="/src/assets/images/hero_zoravelle_sanctuary_1796650959593.jpg"
          alt="ZORAVELLE botanical skincare atelier collection"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-[#202C25]/12">
        <div className="space-y-2">
          <h2 className="font-display text-xl text-[#202C25]">01. Breathable Textures</h2>
          <p className="text-sm text-[#202C25]/75 leading-relaxed">
            Every demonstration formulation profile is thoughtfully envisioned for soft absorption and non-sticky comfort across tropical seasons.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-xl text-[#202C25]">02. Honest Presentation</h2>
          <p className="text-sm text-[#202C25]/75 leading-relaxed">
            No exaggerated promises or fabricated claims—only calm ritual guidance, clear BDT pricing, and transparent checkout across Bangladesh.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-xl text-[#202C25]">03. Nationwide Care</h2>
          <p className="text-sm text-[#202C25]/75 leading-relaxed">
            Delivering to all 64 districts with Cash on Delivery, bKash, and Nagad payment options tailored for local shoppers.
          </p>
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="bg-[#344D3E] text-[#F8F6F0] px-7 py-3 text-sm font-medium hover:bg-[#202C25]"
        >
          Explore the Collection
        </button>
      </div>
    </main>
  );
}

export function ContactPage() {
  const { config, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (res.ok) {
        setName('');
        setEmail('');
        setPhone('');
        setSubject('');
        setMessage('');
        showToast(data.message || 'Inquiry received.');
      } else {
        showToast(data.error || 'Could not send message.');
      }
    } catch {
      showToast('Network error.');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
      <div className="lg:col-span-5 space-y-6">
        <p className="text-xs uppercase tracking-[0.2em] text-[#B59A6A]">Client Concierge</p>
        <h1 className="font-display text-4xl text-[#202C25]">Contact ZORAVELLE</h1>
        <p className="text-sm text-[#202C25]/75 leading-relaxed">
          Have a question about an order, delivery in Bangladesh, or our collection? Reach our Dhaka concierge team directly.
        </p>
        <div className="space-y-3 pt-4 border-t border-[#202C25]/12 text-sm">
          <p>
            <span className="text-[#202C25]/55">Email:</span>{' '}
            {config?.settings?.supportEmail || 'concierge@zoravelle.com'}
          </p>
          <p>
            <span className="text-[#202C25]/55">WhatsApp:</span>{' '}
            {config?.settings?.whatsappNumber || '+8801700000000'}
          </p>
          <p>
            <span className="text-[#202C25]/55">Atelier:</span> Gulshan 2, Dhaka 1212, Bangladesh
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-[#FFFFFF] border border-[#202C25]/10 p-6 sm:p-8 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cnt-name" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
              Name *
            </label>
            <input
              id="cnt-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cnt-email" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
              Email *
            </label>
            <input
              id="cnt-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cnt-phone" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
              Phone (Optional)
            </label>
            <input
              id="cnt-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cnt-subject" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
              Subject
            </label>
            <input
              id="cnt-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
            />
          </div>
        </div>
        <div>
          <label htmlFor="cnt-msg" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
            Message *
          </label>
          <textarea
            id="cnt-msg"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={sending}
          className="bg-[#344D3E] text-[#F8F6F0] px-7 py-3 text-sm font-medium hover:bg-[#202C25] disabled:opacity-50"
        >
          {sending ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </main>
  );
}

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqs = [
    {
      q: 'Which areas in Bangladesh do you deliver to?',
      a: 'We deliver nationwide across all 64 districts of Bangladesh, with same/next-day dispatch inside Dhaka and 2–4 day courier delivery outside Dhaka.',
    },
    {
      q: 'What payment methods are accepted?',
      a: 'You may choose Cash on Delivery (COD), bKash Merchant Checkout, or Nagad Merchant Checkout. Note that digital gateways run in clearly labelled Test Mode until live merchant keys are added.',
    },
    {
      q: 'Do I need an account to place an order?',
      a: 'No. Guest checkout is supported for all customers, and you can track any order anytime using your Order Number and mobile phone number.',
    },
    {
      q: 'Are the products shown currently demo items?',
      a: 'Yes. Products marked Demo in this showcase represent demonstration storefront content with illustrative pricing in BDT.',
    },
  ];

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#B59A6A] mb-2">Help Center</p>
        <h1 className="font-display text-4xl text-[#202C25]">Frequently Asked Questions</h1>
      </div>

      <div className="divide-y divide-[#202C25]/12 border-y border-[#202C25]/12">
        {faqs.map((item, idx) => (
          <div key={item.q} className="py-4">
            <button
              type="button"
              aria-expanded={openIdx === idx}
              onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              className="w-full flex items-center justify-between text-left py-2 text-base font-medium text-[#202C25]"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`}
              />
            </button>
            {openIdx === idx && (
              <p className="pt-2 pb-2 text-sm text-[#202C25]/75 leading-relaxed">{item.a}</p>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}

export function PolicyPage({ type }: { type: 'privacy' | 'returns' | 'terms' }) {
  const titles = {
    privacy: 'Privacy Policy',
    returns: 'Return & Refund Policy',
    terms: 'Terms & Conditions',
  };

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-6">
      <p className="text-xs uppercase tracking-[0.2em] text-[#B59A6A]">ZORAVELLE Policies</p>
      <h1 className="font-display text-4xl text-[#202C25]">{titles[type]}</h1>
      <div className="space-y-4 text-sm text-[#202C25]/80 leading-relaxed bg-[#FFFFFF] border border-[#202C25]/10 p-8">
        {type === 'privacy' && (
          <>
            <p>
              ZORAVELLE collects only the delivery, contact, and order details necessary to fulfill your skincare orders across Bangladesh and provide order tracking support.
            </p>
            <p>
              We never store customer mobile banking PINs or OTPs. All bKash and Nagad checkouts are initiated through server-side merchant endpoints.
            </p>
          </>
        )}
        {type === 'returns' && (
          <>
            <p>
              Unopened and sealed products may be returned or exchanged within 7 days of delivery in Bangladesh if damaged in transit or incorrect upon inspection.
            </p>
            <p>
              For assistance, contact our Dhaka concierge with your Order Number (e.g. ZOR-2026-00001) and registered mobile phone number.
            </p>
          </>
        )}
        {type === 'terms' && (
          <>
            <p>
              All prices are listed in Bangladeshi Taka (৳ BDT). Delivery charges depend on district selection and active free-delivery thresholds configured by ZORAVELLE.
            </p>
            <p>
              Sample products labelled Demo are provided for storefront demonstration purposes.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
