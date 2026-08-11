import React from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { TabType } from '../types';

interface SupplementAdviceViewProps {
  onSelectTab: (tab: TabType) => void;
}

export const SupplementAdviceView: React.FC<SupplementAdviceViewProps> = ({ onSelectTab }) => {
  return (
    <main className="max-w-md mx-auto space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Title Header */}
      <div className="flex justify-between items-center">
        <div>
          <span className="text-xs font-bold text-secondary uppercase tracking-wider">AI Supplement Analysis</span>
          <h2 className="text-2xl font-black text-on-surface">Cart Intelligence</h2>
        </div>
        <button 
          onClick={() => onSelectTab('store')}
          className="neo-button-secondary p-2.5 rounded-full text-on-surface-variant hover:text-primary"
        >
          <MaterialSymbol icon="close" className="text-xl" />
        </button>
      </div>

      {/* Cart Item Card */}
      <section className="neo-convex rounded-3xl p-6 space-y-4">
        <div className="flex gap-4 items-center">
          <div className="w-20 h-20 neo-concave rounded-2xl p-1 overflow-hidden shrink-0">
            <img 
              src="https://images.unsplash.com/photo-1593095948071-474c5cc2989d?auto=format&fit=crop&q=80&w=500" 
              alt="Hydrolyzed Whey Isolate"
              className="w-full h-full object-cover rounded-xl"
            />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-primary uppercase tracking-wider">IN YOUR CART</span>
            <h3 className="text-base font-black text-on-surface">Hydrolyzed Whey Isolate</h3>
            <p className="text-xs text-on-surface-variant">Vanilla Bean • 2.2 lbs</p>
            <span className="text-base font-black text-primary mt-1 block">$54.99</span>
          </div>
        </div>

        {/* AI Analysis Dark Container */}
        <div className="bg-[#171c21] text-white rounded-3xl p-5 space-y-3 shadow-2xl border border-white/10">
          <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-extrabold">
            <MaterialSymbol icon="sparkles" fill className="text-base" />
            <span>+ AI Analysis</span>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">
            Based on your current goal of <strong className="text-white">dropping 4kg</strong> while preserving muscle mass, this hydrolyzed isolate is highly recommended. The rapid absorption rate pairs perfectly with your <strong className="text-white">high-intensity metabolic conditioning</strong> sessions.
          </p>

          <div className="flex items-center gap-2 text-[11px] text-emerald-400 pt-1 font-bold">
            <MaterialSymbol icon="check_circle" fill className="text-sm" />
            <span>Matches Caloric Deficit Plan</span>
          </div>
        </div>

        {/* Recommendation Score Ring */}
        <div className="flex items-center justify-between p-2">
          <div>
            <h4 className="text-xs font-bold text-on-surface">Recommendation Score</h4>
            <p className="text-[11px] text-on-surface-variant">Based on your biometric data</p>
          </div>

          <div className="w-14 h-14 rounded-full neo-concave flex items-center justify-center text-primary font-black text-lg">
            92
          </div>
        </div>

        <button 
          onClick={() => onSelectTab('checkout')}
          className="w-full h-14 rounded-2xl neo-button-primary text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95"
        >
          <MaterialSymbol icon="lock" />
          Proceed to Purchase
        </button>
      </section>

      {/* Signature Quote */}
      <div className="text-center">
        <p className="font-accent-quote text-tertiary text-xl italic" style={{ fontFamily: "'Caveat', cursive" }}>
          "Fuel the machine properly."
        </p>
      </div>
    </main>
  );
};
