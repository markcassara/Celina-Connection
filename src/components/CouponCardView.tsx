import React, { useEffect, useState } from 'react';
import { CheckCircle, Loader2, Megaphone, ShieldCheck, Tag, Ticket } from 'lucide-react';
import { api } from '../lib/api';

export const COUPON_CARD_CATEGORIES = [
  'Roofing',
  'Italian Dining',
  'Mexican Dining',
  'Coffee & Tea',
  'HVAC',
  'Plumbing',
  'Electric & Solar',
  'Lawn & Landscape',
  'Cleaning',
  'Pest Control',
  'Auto Services',
  'Salon & Beauty',
  'Fitness',
  'Dental',
  'Insurance',
  'Real Estate',
  'Pet Services',
  'Hardware & Retail',
  'Chiropractic',
  'Mortgage & Lending',
];

export type CouponCardTier = 'standard' | 'featured' | 'hero';

type CouponCardClaims = {
  categories: { category: string; claimed: boolean }[];
  featuredClaimed: boolean;
  heroClaimed: boolean;
  paidCount: number;
  soldOut: boolean;
  prices: { standard: number; featured: number; hero: number; bundle: number };
  priceBracket: 'first10' | 'next10';
};

const FALLBACK_PRICES = { standard: 20000, featured: 28000, hero: 40000, bundle: 63800 };
const REGULAR_PRICES = { standard: 250, featured: 350, hero: 500 };
const FIRST10_PRICES = { standard: 200, featured: 280, hero: 400 };
const NEXT10_PRICES = { standard: 225, featured: 315, hero: 450 };

const TIERS: { id: CouponCardTier; name: string; blurb: string; slots: string }[] = [
  { id: 'standard', name: 'Standard', blurb: 'Your coupon on the card — one slot per category.', slots: '18 slots' },
  { id: 'featured', name: 'Featured', blurb: 'Full-width spot at the top of the back of the card.', slots: '1 slot' },
  { id: 'hero', name: 'Premium Hero', blurb: 'Full-width spot at the top of the front of the card.', slots: '1 slot' },
];

const INITIAL_FORM = {
  business: '',
  contactName: '',
  email: '',
  phone: '',
  offer: '',
  company: '',
};

type CouponCardForm = typeof INITIAL_FORM;

export default function CouponCardView() {
  const [form, setForm] = useState<CouponCardForm>(INITIAL_FORM);
  const [tier, setTier] = useState<CouponCardTier>('standard');
  const [category, setCategory] = useState('');
  const [bundle, setBundle] = useState(false);
  const [claims, setClaims] = useState<CouponCardClaims | null>(null);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [paymentNotice, setPaymentNotice] = useState<'success' | 'cancel' | null>(null);

  useEffect(() => {
    api.couponCardClaims().then(setClaims).catch(() => {});
  }, []);

  useEffect(() => {
    const couponPayment = new URLSearchParams(window.location.search).get('coupon_payment');
    if (couponPayment === 'success' || couponPayment === 'cancel') {
      setPaymentNotice(couponPayment);
      window.history.replaceState({}, document.title, '/coupon-card');
    }
  }, []);

  const prices = claims?.prices || FALLBACK_PRICES;
  const claimedCategories = new Set((claims?.categories || []).filter((c) => c.claimed).map((c) => c.category));
  const featuredClaimed = !!claims?.featuredClaimed;
  const heroClaimed = !!claims?.heroClaimed;
  const paidCount = claims?.paidCount || 0;
  const slotsLeft = Math.max(0, 20 - paidCount);
  const soldOut = !!claims?.soldOut;

  const tierTaken = (id: CouponCardTier) => (id === 'featured' && featuredClaimed) || (id === 'hero' && heroClaimed);
  const effectiveTier = tierTaken(tier) ? 'standard' : tier;
  const isBundle = bundle && effectiveTier === 'standard';
  const totalCents = isBundle ? prices.bundle : prices[effectiveTier];
  const totalDollars = (totalCents / 100).toFixed(0);

  const updateField = (field: keyof CouponCardForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');
    try {
      if (!category) throw new Error('Choose a category for your coupon.');
      if (!form.offer.trim()) throw new Error('Add your coupon offer — the exact text printed on the card.');
      const result = await api.createCouponCardCheckout({
        business: form.business.trim(),
        contactName: form.contactName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        offer: form.offer.trim(),
        tier: effectiveTier,
        category,
        bundle: isBundle,
        company: form.company,
      });
      if (!result.url) throw new Error('Checkout is unavailable right now. Please try again.');
      const destination = new URL(result.url);
      if (destination.protocol !== 'https:' || destination.hostname !== 'checkout.stripe.com') {
        throw new Error('Invalid checkout destination.');
      }
      window.location.assign(destination.href);
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'We could not open checkout right now. Please try again.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <div className="rounded-3xl border border-orange-900/20 bg-gradient-to-b from-[#1e2a4a] via-[#3a2b4d] to-[#7a3b1e] p-8 text-center text-white shadow-lg sm:p-10">
          <p className="text-xs font-bold tracking-[0.25em] text-amber-300 uppercase">Celina Coupon Card</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">Lock Your Slot</h1>
          <p className="mt-2 text-2xl font-bold tracking-wide text-amber-200">5,000 Homes. One Card.</p>
          <div className="mx-auto mt-6 h-px w-24 bg-amber-300/70" />
          <p className="mt-6 text-base leading-relaxed text-white/90">
            One oversized 9&times;12 postcard, mailed to 5,000 Celina 75009 homes. Twenty slots, one business per
            category — first paid claim locks the category.
          </p>
          <p className="mt-6 text-sm font-semibold tracking-wide text-amber-200">First batch ships January 1, 2027.</p>
        </div>
        <div className="space-y-5">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-orange-700 uppercase">How it works</p>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Pick your tier and your category, write your coupon offer, and pay by card. Your slot is locked the
              moment payment confirms.
            </p>
          </div>
          <div className="space-y-3 text-slate-800">
            <p className="flex items-start gap-3"><Ticket className="mt-0.5 h-5 w-5 shrink-0 text-orange-700" /><span><strong>20 slots, one per category</strong> — when your category is claimed, it&apos;s gone for this drop.</span></p>
            <p className="flex items-start gap-3"><Tag className="mt-0.5 h-5 w-5 shrink-0 text-orange-700" /><span><strong>Action-taker pricing, this week only</strong> — first 10 slots at 20% off, next 10 at 10% off. {slotsLeft > 0 ? `${slotsLeft} of 20 slots left.` : 'All 20 slots are claimed.'}</span></p>
            <p className="flex items-start gap-3"><Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-orange-700" /><span><strong>Featured and Premium Hero</strong> — full-width spots at the top of the back and front of the card. One of each.</span></p>
            <p className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-orange-700" /><span><strong>Full refund if the drop doesn&apos;t fill</strong> — nothing prints until paid slots cover the drop.</span></p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-2xl font-extrabold text-slate-900">Claim your coupon slot</h2>
        <p className="mt-1 text-sm text-slate-600">Choose a tier and category, then pay by card to lock your slot. Questions? Email info@celinaconnection.com.</p>
        {claims?.priceBracket === 'next10' && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl bg-orange-50 p-4 text-orange-900">
            <p className="text-sm font-semibold leading-relaxed">The first 10 slots are gone — remaining slots are 10% off this week (Standard ${prices.standard / 100}, Featured ${prices.featured / 100}, Premium Hero ${prices.hero / 100}).</p>
          </div>
        )}
        {paymentNotice === 'success' && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-900">
            <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-sm font-semibold leading-relaxed">Payment received — your slot is locked. Watch your inbox for confirmation and the next steps.</p>
          </div>
        )}
        {paymentNotice === 'cancel' && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-amber-900">
            <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-sm font-semibold leading-relaxed">Checkout was canceled — no charge was made. Your slot isn&apos;t locked yet; pick it again whenever you&apos;re ready.</p>
          </div>
        )}
        {soldOut ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-slate-100 p-4 text-slate-800">
            <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-sm font-semibold leading-relaxed">All 20 slots for this drop are claimed. Email info@celinaconnection.com to join the waitlist for the next drop.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div>
              <p className="text-sm font-bold text-slate-800">1. Choose your tier *</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {TIERS.map((option) => {
                  const taken = tierTaken(option.id);
                  const selected = effectiveTier === option.id;
                  const price = prices[option.id] / 100;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={taken}
                      onClick={() => { setTier(option.id); setBundle(false); }}
                      className={`rounded-xl border px-3 py-3 text-left disabled:opacity-50 ${selected ? 'border-slate-900 bg-white shadow-sm' : 'border-slate-200 bg-white'}`}
                    >
                      <span className="block text-sm font-bold text-slate-800">{option.name}</span>
                      <span className="mt-1 block text-lg font-extrabold text-slate-900">
                        ${price}
                        <span className="ml-2 text-sm font-semibold text-slate-400 line-through">${REGULAR_PRICES[option.id]}</span>
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-500">
                        First 10: ${FIRST10_PRICES[option.id]} · Next 10: ${NEXT10_PRICES[option.id]}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-600">{option.blurb}</span>
                      <span className="mt-1 block text-xs font-bold text-slate-500">{taken ? 'Claimed' : option.slots}</span>
                    </button>
                  );
                })}
              </div>
              {effectiveTier === 'standard' && (
                <label className="mt-3 flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-800">
                  <input type="checkbox" checked={isBundle} onChange={(e) => setBundle(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-slate-900" />
                  <span>3-drop bundle — lock this category for three drops, ${prices.bundle / 100} paid up front <span className="font-normal text-slate-600">(save 15% vs. three single drops)</span></span>
                </label>
              )}
            </div>

            <div>
              <p className="text-sm font-bold text-slate-800">2. Choose your category *</p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {COUPON_CARD_CATEGORIES.map((item) => {
                  const claimed = claimedCategories.has(item);
                  const selected = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={claimed}
                      onClick={() => setCategory(item)}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold disabled:opacity-50 ${selected ? 'border-slate-900 bg-slate-900 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'}`}
                    >
                      {item}{claimed ? ' — Claimed' : ''}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">One business per category. Your category locks the moment payment confirms.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-800">
                Business name *
                <input required value={form.business} onChange={(e) => updateField('business', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" placeholder="Your business name" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                Your name *
                <input required value={form.contactName} onChange={(e) => updateField('contactName', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" placeholder="Jane Smith" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                Email *
                <input required type="email" value={form.email} onChange={(e) => updateField('email', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" placeholder="you@yourbusiness.com" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                Phone *
                <input required type="tel" value={form.phone} onChange={(e) => updateField('phone', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" placeholder="(972) 555-0100" />
              </label>
              <label className="block text-sm font-semibold text-slate-800 sm:col-span-2">
                Your coupon offer — printed exactly as written *
                <input required value={form.offer} maxLength={100} onChange={(e) => updateField('offer', e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" placeholder="e.g. $25 OFF ANY SERVICE CALL" />
              </label>
            </div>
            <input type="text" tabIndex={-1} autoComplete="off" value={form.company} onChange={(e) => updateField('company', e.target.value)} className="hidden" aria-hidden="true" />
            {status === 'error' && <p className="text-sm font-semibold text-red-700">{message}</p>}
            <div>
              <button type="submit" disabled={status === 'submitting' || !category} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-8 py-3 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-60">
                {status === 'submitting' && <Loader2 className="h-4 w-4 animate-spin" />}
                {status === 'submitting' ? 'Opening secure checkout…' : `Pay $${totalDollars} by card — lock my slot`}
              </button>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">Secure payment with Stripe. Full refund if the drop doesn&apos;t fill. First batch ships January 1, 2027.</p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
