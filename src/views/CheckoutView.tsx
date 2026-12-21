import React, { useState, useEffect } from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { CartItem, TabType, Coupon, StepOfferTier } from '../types';
import { apiService } from '../services/apiService';

interface CheckoutViewProps {
  onSelectTab: (tab: TabType) => void;
  cart: CartItem[];
  onClearCart: () => void;
  stepCount?: number;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({ onSelectTab, cart, onClearCart, stepCount = 0 }) => {
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple' | 'google'>('card');
  const [cardNumber, setCardNumber] = useState('•••• •••• •••• 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvc, setCvc] = useState('321');
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  // Step-based reward state
  const [stepTiers, setStepTiers] = useState<StepOfferTier[]>([]);
  const [stepBestOffer, setStepBestOffer] = useState<Coupon | null>(null);
  const isStepRewardApplied = !!appliedCoupon && appliedCoupon.code.startsWith('STEP');

  // Default fallback item if cart empty
  const defaultItems: CartItem[] = [
    {
      supplement: {
        id: '2',
        name: 'Cold-Filtered Whey Isolate',
        dosage: '30g Scoop',
        time: 'Post Workout',
        category: 'Protein',
        price: 54.99,
        taken: false,
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?auto=format&fit=crop&q=80&w=500',
        description: 'Hydrolyzed whey isolate for maximum protein synthesis.'
      },
      quantity: 1
    }
  ];

  const activeCart = cart.length > 0 ? cart : defaultItems;

  const subtotal = activeCart.reduce((sum, item) => sum + (item.supplement.price * item.quantity), 0);
  const discount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const shipping = 0; // Free express shipping
  const total = Math.max(0, subtotal - discount + shipping);

  // Fetch earned step rewards whenever cart value or steps change
  useEffect(() => {
    let cancelled = false;
    const loadStepOffers = async () => {
      try {
        const res = await apiService.fetchStepOffers(stepCount, subtotal);
        if (!cancelled) {
          setStepTiers(res.tiers || []);
          setStepBestOffer(res.bestOffer || null);
          // Auto-apply best step reward if user already had one applied and it upgraded
          if (res.bestOffer && appliedCoupon?.code.startsWith('STEP') && res.bestOffer.code !== appliedCoupon.code) {
            setAppliedCoupon(res.bestOffer);
            setCouponSuccess(`Upgraded to ${res.bestOffer.code} — saved $${res.bestOffer.discountAmount.toFixed(2)}!`);
          }
        }
      } catch (err) {
        console.error('Failed to load step offers:', err);
      }
    };
    loadStepOffers();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepCount, subtotal]);

  // Apply the best earned step reward as the active discount
  const handleApplyStepReward = () => {
    if (!stepBestOffer) return;
    setAppliedCoupon(stepBestOffer);
    setCouponInput('');
    setCouponError(null);
    setCouponSuccess(`Step reward ${stepBestOffer.code} applied! Saved $${stepBestOffer.discountAmount.toFixed(2)} 🚶`);
  };

  const handleApplyCoupon = async (codeToApply?: string) => {
    const code = (codeToApply || couponInput).trim();
    if (!code) {
      setCouponError('Please enter a coupon code');
      return;
    }

    setValidating(true);
    setCouponError(null);
    setCouponSuccess(null);

    try {
      const result = await apiService.validateCoupon(code, subtotal);
      setAppliedCoupon(result);
      setCouponSuccess(`Coupon '${result.code}' applied! Saved $${result.discountAmount.toFixed(2)}`);
      setCouponInput(result.code);
    } catch (err: any) {
      setCouponError(err.message || 'Invalid promo code');
    } finally {
      setValidating(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponSuccess(null);
    setCouponError(null);
    setCouponInput('');
  };

  const handleCompletePurchase = async () => {
    setSubmitting(true);
    try {
      await apiService.createOrder({
        cartItems: activeCart,
        subtotal,
        discount,
        couponCode: appliedCoupon?.code,
        total,
        paymentMethod
      });

      setIsSuccess(true);
      setTimeout(() => {
        onClearCart();
        setIsSuccess(false);
        onSelectTab('store');
      }, 2500);
    } catch (err) {
      console.error('Order creation error:', err);
      setIsSuccess(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <main className="max-w-md mx-auto my-12 p-8 neo-convex rounded-3xl text-center space-y-4 animate-in zoom-in-95 duration-300">
        <div className="w-20 h-20 rounded-full neo-concave flex items-center justify-center text-emerald-600 mx-auto shadow-inner">
          <MaterialSymbol icon="check_circle" fill className="text-5xl" />
        </div>
        <h2 className="text-3xl font-black text-on-surface">Order Confirmed!</h2>
        <p className="text-xs text-on-surface-variant leading-relaxed">
          Your supplement order of <strong className="text-primary">${total.toFixed(2)}</strong> has been saved and is scheduled for express delivery.
        </p>
        {appliedCoupon && (
          <div className="bg-emerald-50 text-emerald-800 text-xs font-bold py-2 px-4 rounded-xl inline-block">
            🎉 Applied Coupon {appliedCoupon.code} saved you ${discount.toFixed(2)}!
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="max-w-md mx-auto space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Top Header with Back Arrow */}
      <div className="flex justify-between items-center">
        <button 
          onClick={() => onSelectTab('store')}
          className="w-10 h-10 neo-button-secondary rounded-full flex items-center justify-center text-on-surface hover:text-primary active:scale-90"
        >
          <MaterialSymbol icon="arrow_back" className="text-xl" />
        </button>
        <h2 className="text-xl font-black text-on-surface text-center flex-1">Supplement Checkout</h2>
        <div className="w-10 h-10"></div>
      </div>

      {/* Cart Summary Card */}
      <section className="neo-convex rounded-3xl p-6 space-y-4">
        <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Cart Items ({activeCart.length})</h3>

        <div className="space-y-3 max-h-56 overflow-y-auto no-scrollbar pr-1">
          {activeCart.map((item) => (
            <div key={item.supplement.id} className="flex gap-4 items-center neo-concave p-3.5 rounded-2xl">
              <img 
                src={item.supplement.image}
                alt={item.supplement.name}
                className="w-14 h-14 object-cover rounded-xl shrink-0"
              />
              <div className="flex-1">
                <h4 className="text-xs font-black text-on-surface">{item.supplement.name}</h4>
                <p className="text-[11px] text-on-surface-variant">{item.supplement.dosage} • {item.supplement.category}</p>
                <span className="text-xs font-black text-primary mt-0.5 block">${item.supplement.price.toFixed(2)}</span>
              </div>
              <div className="neo-convex px-2.5 py-1 rounded-xl text-xs font-extrabold text-on-surface">
                Qty: {item.quantity}
              </div>
            </div>
          ))}
        </div>

        {/* Promo / Coupon Code Section */}
        <div className="pt-2 border-t border-surface-container-high space-y-3">
          <label className="text-xs font-bold text-on-surface-variant block uppercase tracking-wider">
            Promo / Coupon Code
          </label>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. FIT20 or SUPP10"
              value={couponInput}
              onChange={(e) => {
                setCouponInput(e.target.value);
                setCouponError(null);
              }}
              className="flex-1 neo-concave p-3 rounded-xl text-xs text-on-surface uppercase font-bold tracking-wider bg-background border-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="button"
              onClick={() => handleApplyCoupon()}
              disabled={validating}
              className="neo-button-primary text-xs font-extrabold px-4 py-3 rounded-xl shadow-md active:scale-95 disabled:opacity-50"
            >
              {validating ? 'Checking...' : 'Apply'}
            </button>
          </div>

          {/* Quick Coupon Chips */}
          <div className="flex flex-wrap gap-1.5 text-[10px] font-extrabold">
            <span className="text-on-surface-variant self-center font-normal mr-1">Available:</span>
            {[
              { code: 'FIT20', tag: '20% OFF' },
              { code: 'SUPP10', tag: '$10 OFF' },
              { code: 'FLEX50', tag: '50% OFF' },
              { code: 'HEALTH15', tag: '15% OFF' },
            ].map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => handleApplyCoupon(c.code)}
                className={`px-2.5 py-1 rounded-lg border transition-all ${
                  appliedCoupon?.code === c.code
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700'
                    : 'neo-concave text-on-surface hover:text-primary'
                }`}
              >
                🏷️ {c.code} ({c.tag})
              </button>
            ))}
          </div>

          {/* Feedback status messages */}
          {couponError && (
            <p className="text-xs text-rose-500 font-bold bg-rose-50 p-2.5 rounded-xl border border-rose-200 animate-in fade-in">
              ⚠️ {couponError}
            </p>
          )}

          {couponSuccess && appliedCoupon && (
            <div className="flex justify-between items-center neo-concave p-3 rounded-xl border-l-4 border-emerald-500 bg-emerald-50/20">
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                <MaterialSymbol icon="local_offer" fill className="text-sm text-emerald-600" />
                Code <strong>{appliedCoupon.code}</strong> Applied ({appliedCoupon.description})
              </span>
              <button
                type="button"
                onClick={handleRemoveCoupon}
                className="text-[10px] text-rose-500 font-extrabold uppercase hover:underline ml-2"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {/* Step-Based Rewards Section */}
        {stepTiers.length > 0 && (
          <div className="pt-2 border-t border-surface-container-high space-y-3">
            <label className="text-xs font-bold text-on-surface-variant block uppercase tracking-wider">
              🚶 Step Rewards ({stepCount.toLocaleString()} steps today)
            </label>

            <div className="flex flex-wrap gap-1.5 text-[10px] font-extrabold">
              {stepTiers.map((tier) => (
                <span
                  key={tier.code}
                  className={`px-2.5 py-1 rounded-lg border transition-all ${
                    tier.earned
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700'
                      : 'neo-concave text-on-surface-variant opacity-60'
                  }`}
                >
                  {tier.earned ? '✓' : '🔒'} {tier.code} ({tier.value}% off)
                  {!tier.earned && ` — ${tier.stepsRemaining.toLocaleString()} steps left`}
                </span>
              ))}
            </div>

            {stepBestOffer && !isStepRewardApplied && (
              <button
                type="button"
                onClick={handleApplyStepReward}
                className="w-full neo-concave p-3 rounded-xl border-l-4 border-emerald-500 bg-emerald-50/20 flex items-center justify-between active:scale-[0.98] transition-transform"
              >
                <span className="text-xs font-bold text-emerald-700 text-left">
                  🎉 You earned <strong>{stepBestOffer.code}</strong> — apply {stepBestOffer.value}% off?
                </span>
                <span className="text-[10px] font-extrabold text-white bg-emerald-500 px-3 py-1.5 rounded-lg shrink-0 ml-2">
                  Apply
                </span>
              </button>
            )}

            {stepBestOffer && isStepRewardApplied && (
              <div className="flex items-center justify-between neo-concave p-3 rounded-xl border-l-4 border-emerald-500 bg-emerald-50/20">
                <span className="text-xs font-bold text-emerald-700">
                  ✓ {appliedCoupon?.code} step reward active
                </span>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="text-[10px] text-rose-500 font-extrabold uppercase hover:underline"
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        )}

        {/* Price Breakdown */}
        <div className="space-y-2 pt-2 text-xs border-t border-surface-container-high">
          <div className="flex justify-between text-on-surface-variant">
            <span>Subtotal</span>
            <span className="font-bold">${subtotal.toFixed(2)}</span>
          </div>

          {appliedCoupon && (
            <div className="flex justify-between text-emerald-600 font-bold">
              <span>
                {isStepRewardApplied ? 'Step Reward' : 'Coupon Discount'} ({appliedCoupon.code})
              </span>
              <span>-${discount.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between text-on-surface-variant">
            <span>Express Shipping</span>
            <span className="text-emerald-600 font-bold">Free</span>
          </div>

          <div className="flex justify-between text-base font-black text-on-surface pt-2 border-t border-surface-container-high">
            <span>Total Payable</span>
            <span className="text-primary text-xl">${total.toFixed(2)}</span>
          </div>
        </div>
      </section>

      {/* Payment Method Section */}
      <section className="neo-convex rounded-3xl p-6 space-y-4">
        <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Payment Method</h3>

        {/* Credit/Debit Card Option */}
        <div 
          onClick={() => setPaymentMethod('card')}
          className={`neo-concave p-4 rounded-2xl cursor-pointer transition-all border ${
            paymentMethod === 'card' ? 'border-primary shadow-lg' : 'border-transparent'
          }`}
        >
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2">
              <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                paymentMethod === 'card' ? 'border-primary bg-primary' : 'border-outline'
              }`}>
                {paymentMethod === 'card' && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
              </span>
              <span className="text-xs font-bold text-on-surface">Credit/Debit Card</span>
            </div>
            <MaterialSymbol icon="credit_card" className="text-primary text-xl" />
          </div>

          {paymentMethod === 'card' && (
            <div className="space-y-3 pt-2">
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="Card Number"
                className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  placeholder="MM/YY"
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                />
                <input
                  type="text"
                  value={cvc}
                  onChange={(e) => setCvc(e.target.value)}
                  placeholder="CVC"
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          )}
        </div>

        {/* Apple Pay Option */}
        <div 
          onClick={() => setPaymentMethod('apple')}
          className={`neo-concave p-4 rounded-2xl flex justify-between items-center cursor-pointer transition-all border ${
            paymentMethod === 'apple' ? 'border-primary shadow-lg' : 'border-transparent'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
              paymentMethod === 'apple' ? 'border-primary bg-primary' : 'border-outline'
            }`}>
              {paymentMethod === 'apple' && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
            </span>
            <span className="text-xs font-bold text-on-surface">Apple Pay</span>
          </div>
          <MaterialSymbol icon="contactless" className="text-on-surface-variant text-xl" />
        </div>

        {/* Google Pay Option */}
        <div 
          onClick={() => setPaymentMethod('google')}
          className={`neo-concave p-4 rounded-2xl flex justify-between items-center cursor-pointer transition-all border ${
            paymentMethod === 'google' ? 'border-primary shadow-lg' : 'border-transparent'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
              paymentMethod === 'google' ? 'border-primary bg-primary' : 'border-outline'
            }`}>
              {paymentMethod === 'google' && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
            </span>
            <span className="text-xs font-bold text-on-surface">Google Pay</span>
          </div>
          <MaterialSymbol icon="account_balance_wallet" className="text-on-surface-variant text-xl" />
        </div>
      </section>

      {/* Signature Quote */}
      <div className="text-center">
        <p className="font-accent-quote text-tertiary text-sm italic" style={{ fontFamily: "'Caveat', cursive" }}>
          Fueling your progress.
        </p>
      </div>

      {/* Complete Purchase Action Button */}
      <button
        onClick={handleCompletePurchase}
        disabled={submitting}
        className="w-full h-14 rounded-2xl neo-button-primary text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 shadow-xl disabled:opacity-50"
      >
        <MaterialSymbol icon="lock" />
        {submitting ? 'Processing Order...' : `Complete Purchase ($${total.toFixed(2)})`}
      </button>
    </main>
  );
};

export default CheckoutView;
