import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Check, 
  Plus, 
  Info, 
  Star, 
  CheckCircle2, 
  X,
  CreditCard,
  AlertTriangle,
  Clock,
  Calendar,
  Layers,
  Sparkles,
  RefreshCw,
  Bell
} from 'lucide-react';
import { Supplement, CartItem, TabType, StepOfferTier } from '../types';
import { apiService } from '../services/apiService';

interface SupplementStoreViewProps {
  onSelectTab: (tab: TabType) => void;
  cart: CartItem[];
  onAddToCart: (supplement: Supplement) => void;
  onClearCart: () => void;
}

export const SupplementStoreView: React.FC<SupplementStoreViewProps> = ({
  onSelectTab,
  cart,
  onAddToCart,
  onClearCart,
}) => {
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'low_stock'>('all');
  const [slotFilter, setSlotFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showCartModal, setShowCartModal] = useState<boolean>(false);
  const [stepTiers, setStepTiers] = useState<StepOfferTier[]>([]);
  const [bestStepOffer, setBestStepOffer] = useState<StepOfferTier | null>(null);

  // New supplement form state
  const [newName, setNewName] = useState('');
  const [newDosage, setNewDosage] = useState('1 Scoop');
  const [newTime, setNewTime] = useState('08:00 AM');
  const [newSlot, setNewSlot] = useState<'morning' | 'afternoon' | 'evening' | 'pre_workout' | 'post_workout' | 'bedtime'>('morning');
  const [newCategory, setNewCategory] = useState('Performance');
  const [newPrice, setNewPrice] = useState('34.99');
  const [newStock, setNewStock] = useState('30');
  const [newFrequency, setNewFrequency] = useState('Daily');
  const [newReminder, setNewReminder] = useState('08:00');

  useEffect(() => {
    loadSupplements();
  }, []);

  // Load earned step-based offers for the promo strip
  useEffect(() => {
    let cancelled = false;
    const loadStepOffers = async () => {
      try {
        const res = await apiService.fetchStepOffers();
        if (!cancelled) {
          setStepTiers(res.tiers || []);
          setBestStepOffer(res.nextTier && res.tiers ? res.tiers.filter(t => t.earned).pop() || null : null);
        }
      } catch (err) {
        console.warn('Step offers unavailable:', err);
      }
    };
    loadStepOffers();
    return () => { cancelled = true; };
  }, []);

  const loadSupplements = async () => {
    setLoading(true);
    try {
      const data = await apiService.fetchSupplementSchedule();
      setSupplements(data);
    } catch (err) {
      console.error('Failed to load supplements', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleSupplementTaken = async (id: string) => {
    // Optimistic UI update
    setSupplements(prev =>
      prev.map(s => {
        if (s.id === id) {
          const nextTaken = !s.taken;
          const nextStock = (nextTaken && (s.stockCount ?? 0) > 0) ? (s.stockCount! - 1) : (s.stockCount ?? 0);
          return { ...s, taken: nextTaken, stockCount: nextStock };
        }
        return s;
      })
    );

    try {
      await apiService.toggleSupplementTaken(id);
    } catch (err) {
      console.warn('API sync failed, maintained local update', err);
    }
  };

  const handleBatchTake = async () => {
    setSupplements(prev =>
      prev.map(s => ({
        ...s,
        taken: true,
        stockCount: (!s.taken && (s.stockCount ?? 0) > 0) ? s.stockCount! - 1 : s.stockCount
      }))
    );

    try {
      await apiService.batchTakeSupplements(slotFilter === 'all' ? undefined : slotFilter);
    } catch (err) {
      console.warn('Batch take failed to sync backend', err);
    }
  };

  const handleAddCustomSupplement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const newItem: Partial<Supplement> = {
      name: newName,
      dosage: newDosage,
      time: newTime,
      timeSlot: newSlot,
      category: newCategory,
      price: parseFloat(newPrice) || 29.99,
      stockCount: parseInt(newStock) || 30,
      stockWarningThreshold: 10,
      frequency: newFrequency,
      reminderTime: newReminder,
      taken: false,
      rating: 5.0,
      image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=500',
      description: `Custom ${newCategory} supplement schedule protocol.`
    };

    const created = await apiService.addCustomSupplement(newItem);
    setSupplements(prev => [created, ...prev]);

    setNewName('');
    setShowAddModal(false);
  };

  // Filtered supplements
  const filteredSupplements = supplements.filter(s => {
    // Status Filter
    if (statusFilter === 'pending' && s.taken) return false;
    if (statusFilter === 'completed' && !s.taken) return false;
    if (statusFilter === 'low_stock' && ((s.stockCount ?? 99) > (s.stockWarningThreshold ?? 10))) return false;

    // Time Slot Filter
    if (slotFilter !== 'all' && s.timeSlot !== slotFilter) return false;

    return true;
  });

  const completedCount = supplements.filter(s => s.taken).length;
  const lowStockCount = supplements.filter(s => (s.stockCount ?? 99) <= (s.stockWarningThreshold ?? 10)).length;
  const cartTotal = cart.reduce((acc, item) => acc + (item.supplement.price * item.quantity), 0);

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <span className="text-xs font-bold text-secondary uppercase tracking-wider">Schedule Protocol & Catalog</span>
          <h2 className="text-2xl md:text-3xl font-black text-on-surface">Supplement Store</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="neo-button-secondary text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-primary" />
            <span className="hidden sm:inline">New Supplement</span>
          </button>

          <button
            onClick={() => setShowCartModal(true)}
            className="neo-button-primary text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 relative shadow-lg"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart ({cart.reduce((a, c) => a + c.quantity, 0)})</span>
          </button>
        </div>
      </div>

      {/* Step Rewards Promo Strip */}
      {stepTiers.length > 0 && (
        <section
          className={`neo-convex rounded-2xl p-4 border-l-4 ${bestStepOffer ? 'border-emerald-500' : 'border-amber-400'} flex flex-col sm:flex-row items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-transform`}
          onClick={() => onSelectTab('step-tracker')}
        >
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full neo-concave flex items-center justify-center shrink-0 ${bestStepOffer ? 'text-emerald-500' : 'text-amber-500'}`}>
              🚶
            </div>
            <div>
              <h4 className="text-sm font-bold text-on-surface">
                {bestStepOffer
                  ? `🎉 ${bestStepOffer.code} Unlocked — ${bestStepOffer.value}% Off at Checkout`
                  : 'Walk to Unlock Supplement Discounts'}
              </h4>
              <p className="text-xs text-on-surface-variant">
                {bestStepOffer
                  ? 'Your step reward applies automatically at checkout.'
                  : stepTiers.length > 0
                    ? `${stepTiers[0].stepsRemaining.toLocaleString()} steps to your first ${stepTiers[0].value}% offer (${stepTiers[0].code})`
                    : 'Track steps with the Step Tracker to earn offers.'}
              </p>
            </div>
          </div>
          <div className="flex gap-1.5 text-[9px] font-extrabold">
            {stepTiers.map((tier) => (
              <span
                key={tier.code}
                className={`px-2 py-1 rounded-lg border ${
                  tier.earned
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700'
                    : 'neo-concave text-on-surface-variant opacity-60'
                }`}
              >
                {tier.earned ? '✓' : '🔒'} {tier.value}%
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Daily Supplement Intake Tracker Section */}
      <section className="neo-convex rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <span className="text-xs font-bold text-on-surface-variant uppercase flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary" /> Daily Protocol Schedule
            </span>
            <h3 className="text-xl font-black text-on-surface">Supplement Tracker</h3>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-600 bg-emerald-100 px-3 py-1.5 rounded-full flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {completedCount} / {supplements.length} Completed
            </span>

            {completedCount < supplements.length && (
              <button
                onClick={handleBatchTake}
                className="neo-button-secondary text-[11px] font-extrabold text-primary px-3 py-1.5 rounded-full flex items-center gap-1 hover:scale-105 transition-transform"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Take All Pending
              </button>
            )}
          </div>
        </div>

        {/* Low Stock Warning Banner */}
        {lowStockCount > 0 && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-amber-700 font-bold">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{lowStockCount} supplement(s) running low on stock! Reorder to maintain continuous protocol.</span>
            </div>
            <button
              onClick={() => setStatusFilter('low_stock')}
              className="bg-amber-500 text-white font-extrabold px-3 py-1 rounded-xl text-[10px] uppercase shadow shrink-0"
            >
              View Low Stock
            </button>
          </div>
        )}

        {/* Protocol Filters */}
        <div className="space-y-3 pt-1">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            {[
              { id: 'all', label: `All (${supplements.length})` },
              { id: 'pending', label: `Pending (${supplements.length - completedCount})` },
              { id: 'completed', label: `Completed (${completedCount})` },
              { id: 'low_stock', label: `Low Stock (${lowStockCount})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3.5 py-1.5 rounded-xl transition-all ${
                  statusFilter === tab.id
                    ? 'bg-primary text-white shadow-md'
                    : 'neo-concave text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Time Slot Filter Pills */}
          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
            {[
              { id: 'all', label: 'All Slots' },
              { id: 'morning', label: '🌅 Morning' },
              { id: 'pre_workout', label: '⚡ Pre-Workout' },
              { id: 'post_workout', label: '🏋️ Post-Workout' },
              { id: 'afternoon', label: '☀️ Afternoon' },
              { id: 'evening', label: '🌆 Evening' },
              { id: 'bedtime', label: '🌙 Bedtime' },
            ].map(slot => (
              <button
                key={slot.id}
                onClick={() => setSlotFilter(slot.id)}
                className={`px-3 py-1 rounded-lg border transition-all ${
                  slotFilter === slot.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {slot.label}
              </button>
            ))}
          </div>
        </div>

        {/* Supplement Schedule Grid */}
        {loading ? (
          <div className="py-8 text-center text-xs text-on-surface-variant font-bold animate-pulse">
            Loading schedule protocol...
          </div>
        ) : filteredSupplements.length === 0 ? (
          <div className="py-8 text-center text-xs text-on-surface-variant font-bold neo-concave rounded-2xl p-4">
            No supplements match the selected protocol filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredSupplements.map((item) => {
              const isLowStock = (item.stockCount ?? 99) <= (item.stockWarningThreshold ?? 10);
              return (
                <div
                  key={item.id}
                  className={`neo-concave rounded-2xl p-4 flex items-center justify-between gap-3 transition-all relative overflow-hidden ${
                    item.taken ? 'border-l-4 border-emerald-500 bg-emerald-50/20' : isLowStock ? 'border-l-4 border-amber-500' : ''
                  }`}
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-extrabold text-on-surface flex items-center gap-1.5">
                        {item.name}
                        {item.taken && <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />}
                      </h4>
                      {isLowStock && (
                        <span className="bg-amber-100 text-amber-800 text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                          Low Stock: {item.stockCount} left
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-on-surface-variant font-medium">
                      <span className="flex items-center gap-1">
                        <Layers className="w-3 h-3 text-primary" /> {item.dosage}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-secondary" /> {item.time} ({item.reminderTime || 'Scheduled'})
                      </span>
                      <span className="flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 text-tertiary" /> {item.frequency || 'Daily'}
                      </span>
                    </div>

                    {isLowStock && (
                      <button
                        onClick={() => onAddToCart(item)}
                        className="text-[10px] font-extrabold text-primary hover:underline flex items-center gap-1 pt-1"
                      >
                        <Plus className="w-3 h-3" /> Quick Reorder to Cart (${item.price.toFixed(2)})
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => toggleSupplementTaken(item.id)}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                      item.taken
                        ? 'bg-emerald-600 text-white shadow-lg scale-105'
                        : 'neo-convex text-on-surface-variant hover:text-primary active:scale-95'
                    }`}
                  >
                    <Check className="w-5 h-5 stroke-[3]" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Supplement Advice Tip */}
      <section className="neo-convex rounded-2xl p-5 flex items-center gap-4 border-l-4 border-primary">
        <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-primary shrink-0">
          <Info className="w-5 h-5" />
        </div>
        <div className="text-xs">
          <h4 className="font-bold text-on-surface">Coach's Supplement Protocol Tip</h4>
          <p className="text-on-surface-variant">
            Take Creatine monohydrate daily at the same time to maintain full muscle saturation levels. Set reminders for workout days to maintain cellular hydration.
          </p>
        </div>
      </section>

      {/* Catalog Grid */}
      <section className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Certified Store Catalog</h3>
          <span className="text-xs font-semibold text-on-surface-variant">{supplements.length} Formulations</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {supplements.map((product) => (
            <div
              key={product.id}
              className="neo-convex rounded-3xl p-5 flex flex-col justify-between space-y-3 hover:scale-[1.01] transition-transform"
            >
              <div className="relative w-full h-44 rounded-2xl neo-concave p-2 overflow-hidden">
                <img src={product.image} alt={product.name} className="w-full h-full object-cover rounded-xl" />
                <span className="absolute top-4 left-4 bg-black/70 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase">
                  {product.category}
                </span>
                <span className="absolute top-4 right-4 bg-white/90 text-amber-500 font-bold text-xs px-2 py-0.5 rounded-full flex items-center gap-1 shadow">
                  <Star className="w-3 h-3 fill-amber-500" /> {product.rating}
                </span>
              </div>

              <div>
                <h4 className="text-base font-black text-on-surface">{product.name}</h4>
                <p className="text-xs text-on-surface-variant line-clamp-2 mt-1">{product.description}</p>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-surface-container-high">
                <span className="text-lg font-black text-primary">${product.price.toFixed(2)}</span>
                <button
                  onClick={() => onAddToCart(product)}
                  className="neo-button-primary text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-md active:scale-95"
                >
                  <Plus className="w-4 h-4" /> Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Add Custom Supplement Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form 
            onSubmit={handleAddCustomSupplement}
            className="neo-convex rounded-3xl p-6 max-w-md w-full space-y-4 animate-in zoom-in-95 duration-200"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black text-on-surface">Add Supplement to Schedule</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full neo-button-secondary flex items-center justify-center text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">Supplement Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Ashwagandha KSM-66"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Dosage</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 600mg"
                  value={newDosage}
                  onChange={(e) => setNewDosage(e.target.value)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Performance">Performance</option>
                  <option value="Protein">Protein</option>
                  <option value="Focus & Energy">Focus & Energy</option>
                  <option value="Health">Health & Vitamins</option>
                  <option value="Recovery">Recovery & Sleep</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Time Slot</label>
                <select
                  value={newSlot}
                  onChange={(e) => setNewSlot(e.target.value as any)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                >
                  <option value="morning">Morning</option>
                  <option value="pre_workout">Pre-Workout</option>
                  <option value="post_workout">Post-Workout</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                  <option value="bedtime">Bedtime</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Reminder Time</label>
                <input
                  type="time"
                  value={newReminder}
                  onChange={(e) => setNewReminder(e.target.value)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Initial Stock Count</label>
                <input
                  type="number"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Catalog Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-1/2 neo-button-secondary py-3 rounded-xl font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-1/2 neo-button-primary text-white font-bold text-xs py-3 rounded-xl shadow-lg active:scale-95"
              >
                Save Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Shopping Cart Modal */}
      {showCartModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="neo-convex rounded-3xl p-6 max-w-md w-full space-y-4 animate-in zoom-in-95 duration-200 relative">
            <button
              onClick={() => setShowCartModal(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full neo-button-secondary flex items-center justify-center text-on-surface"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-on-surface">Shopping Cart</h3>

            {cart.length === 0 ? (
              <p className="text-xs text-on-surface-variant py-4 text-center">Your cart is empty.</p>
            ) : (
              <div className="space-y-3 max-h-60 overflow-y-auto no-scrollbar pr-1">
                {cart.map((item) => (
                  <div key={item.supplement.id} className="neo-concave p-3 rounded-xl flex justify-between items-center">
                    <div>
                      <h5 className="text-xs font-extrabold text-on-surface">{item.supplement.name}</h5>
                      <p className="text-[11px] text-on-surface-variant">Qty: {item.quantity} x ${item.supplement.price.toFixed(2)}</p>
                    </div>
                    <span className="text-xs font-black text-primary">${(item.supplement.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}

                <div className="flex justify-between items-center pt-3 border-t border-surface-container-high text-sm font-black">
                  <span>Subtotal Amount:</span>
                  <span className="text-primary text-base">${cartTotal.toFixed(2)}</span>
                </div>

                <button
                  onClick={() => {
                    setShowCartModal(false);
                    onSelectTab('checkout');
                  }}
                  className="w-full neo-button-primary py-3.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95"
                >
                  <CreditCard className="w-4 h-4" /> Proceed to Checkout
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplementStoreView;
