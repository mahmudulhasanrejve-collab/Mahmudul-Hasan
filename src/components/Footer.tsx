import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { navigate, t, config, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const whatsapp = config?.settings?.whatsappNumber || '+8801700000000';
  const instagram = config?.settings?.instagramHandle || '@zoravelle.bd';
  const facebookUrl = config?.settings?.facebookUrl || 'https://facebook.com/zoravelle.bd';
  const supportEmail = config?.settings?.supportEmail || 'concierge@zoravelle.com';

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (res.ok) {
        setEmail('');
        showToast(data.message || 'Welcome to ZORAVELLE Journal.');
      } else {
        showToast(data.error || 'Could not subscribe.');
      }
    } catch {
      showToast('Network error while subscribing.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDigits = whatsapp.replace(/[^\d]/g, '');

  return (
    <footer className="bg-[#202C25] text-[#F8F6F0] mt-20 no-print">
      {/* Newsletter Band */}
      <div className="border-b border-[#F8F6F0]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl text-[#F8F6F0] text-balance">
              {t.newsletterHeading}
            </h2>
            <p className="text-sm text-[#DFE7DC]/80 max-w-xl leading-relaxed">
              {t.newsletterSub}
            </p>
          </div>
          <form
            onSubmit={handleSubscribe}
            className="lg:col-span-6 flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="footer-newsletter" className="sr-only">
              Email address
            </label>
            <input
              id="footer-newsletter"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 bg-[#F8F6F0]/10 border border-[#F8F6F0]/25 px-4 py-3 text-sm text-[#F8F6F0] placeholder:text-[#F8F6F0]/50 focus:outline-none focus:border-[#B59A6A]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="bg-[#B59A6A] text-[#202C25] font-medium text-sm px-7 py-3 hover:bg-[#F8F6F0] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {submitting ? 'Joining...' : t.subscribe}
            </button>
          </form>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <p className="font-display text-2xl tracking-[0.22em] font-semibold">ZORAVELLE</p>
          <p className="text-sm text-[#DFE7DC]/75 leading-relaxed">
            Beauty Begins With You. Luxury skincare curated in Dhaka for radiant daily rituals across Bangladesh.
          </p>
          <p className="text-xs text-[#B59A6A] tracking-wide">
            BDT (৳) · Cash on Delivery · bKash · Nagad
          </p>
        </div>

        <div className="space-y-3 text-sm">
          <p className="text-xs uppercase tracking-[0.16em] text-[#B59A6A] font-medium">
            Boutique
          </p>
          <ul className="space-y-2 text-[#DFE7DC]/80">
            <li>
              <a
                href="/shop"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/shop');
                }}
                className="hover:text-[#F8F6F0]"
              >
                All Skincare
              </a>
            </li>
            <li>
              <a
                href="/shop?category=serums"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/shop?category=serums');
                }}
                className="hover:text-[#F8F6F0]"
              >
                Botanical Serums
              </a>
            </li>
            <li>
              <a
                href="/shop?category=moisturizers"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/shop?category=moisturizers');
                }}
                className="hover:text-[#F8F6F0]"
              >
                Moisturizers
              </a>
            </li>
            <li>
              <a
                href="/track"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/track');
                }}
                className="hover:text-[#F8F6F0]"
              >
                Track Your Order
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-3 text-sm">
          <p className="text-xs uppercase tracking-[0.16em] text-[#B59A6A] font-medium">
            Maison & Care
          </p>
          <ul className="space-y-2 text-[#DFE7DC]/80">
            <li>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/about');
                }}
                className="hover:text-[#F8F6F0]"
              >
                About ZORAVELLE
              </a>
            </li>
            <li>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact');
                }}
                className="hover:text-[#F8F6F0]"
              >
                Contact Concierge
              </a>
            </li>
            <li>
              <a
                href="/faq"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/faq');
                }}
                className="hover:text-[#F8F6F0]"
              >
                FAQ & Delivery Guide
              </a>
            </li>
            <li>
              <a
                href="/returns"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/returns');
                }}
                className="hover:text-[#F8F6F0]"
              >
                Returns & Refunds
              </a>
            </li>
            <li>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/privacy');
                }}
                className="hover:text-[#F8F6F0]"
              >
                Privacy Policy
              </a>
            </li>
            <li>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/terms');
                }}
                className="hover:text-[#F8F6F0]"
              >
                Terms & Conditions
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-3 text-sm">
          <p className="text-xs uppercase tracking-[0.16em] text-[#B59A6A] font-medium">
            Bangladesh Concierge
          </p>
          <p className="text-[#DFE7DC]/80">{supportEmail}</p>
          <p className="text-[#DFE7DC]/80">Dhaka Atelier · Gulshan & Banani</p>
          <div className="pt-2 space-y-2">
            <a
              href={`https://wa.me/${whatsappDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[#B59A6A]/50 px-4 py-2 text-xs text-[#F8F6F0] hover:bg-[#344D3E] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#B59A6A]" />
              <span>WhatsApp Support ({whatsapp})</span>
            </a>
            <div className="flex items-center gap-4 pt-1 text-xs text-[#DFE7DC]/70">
              <a
                href={`https://instagram.com/${instagram.replace('@', '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F8F6F0]"
              >
                Instagram ({instagram})
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F8F6F0]"
              >
                Facebook
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#F8F6F0]/10 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#DFE7DC]/60">
          <p>© {new Date().getFullYear()} ZORAVELLE Bangladesh. All rights reserved.</p>
          <p>Sample catalog items marked Demo are illustrative storefront formulations.</p>
        </div>
      </div>
    </footer>
  );
}
