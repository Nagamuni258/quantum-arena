import React, { useState, useEffect } from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { TabType } from '../types';

interface SetCompleteViewProps {
  onSelectTab: (tab: TabType) => void;
}

export const SetCompleteView: React.FC<SetCompleteViewProps> = ({ onSelectTab }) => {
  const [restSeconds, setRestSeconds] = useState(65);

  useEffect(() => {
    const interval = setInterval(() => {
      setRestSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatRest = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <main className="px-margin-mobile md:px-margin-desktop py-lg pb-32 max-w-4xl mx-auto space-y-4 flex flex-col items-center animate-in fade-in duration-300">
      {/* Header */}
      <div className="text-center w-full mb-2">
        <h1 className="font-display-lg text-display-lg text-on-surface mb-1 text-3xl font-black">Set Complete</h1>
        <p className="font-body-base text-body-base text-on-surface-variant text-xs">Barbell Squats - Set 3 of 4</p>
      </div>

      {/* Form Score Card */}
      <section className="neo-convex w-full p-6 flex flex-col items-center relative overflow-hidden rounded-3xl">
        <h2 className="font-title-sm text-title-sm text-on-surface-variant mb-4 text-center w-full text-sm font-semibold">Form Score</h2>
        
        <div className="relative flex justify-center items-center mb-6">
          {/* Neumorphic Ring Base */}
          <div className="absolute w-[140px] h-[140px] rounded-full neo-concave"></div>
          {/* SVG Progress */}
          <svg className="w-40 h-40 relative z-10" viewBox="0 0 160 160">
            <circle className="text-surface-variant stroke-current" cx="80" cy="80" r="70" strokeWidth="12" fill="none"></circle>
            <circle className="text-primary stroke-current progress-ring__circle" cx="80" cy="80" r="70" strokeWidth="12" fill="none" strokeDasharray="439.8" strokeDashoffset="35.18" strokeLinecap="round"></circle>
          </svg>
          {/* Center Score Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
            <span className="font-display-lg text-display-lg text-primary tracking-tight text-4xl font-black">
              92<span className="text-2xl">%</span>
            </span>
          </div>
        </div>

        {/* Performance Stats Grid */}
        <div className="grid grid-cols-3 gap-3 w-full">
          <div className="neo-concave p-3 rounded-xl flex flex-col items-center justify-center text-center">
            <span className="font-label-caps text-label-caps text-on-surface-variant mb-1 text-[10px] uppercase font-bold">Reps</span>
            <span className="font-headline-md text-headline-md text-on-surface font-extrabold text-base">12</span>
          </div>
          <div className="neo-concave p-3 rounded-xl flex flex-col items-center justify-center text-center">
            <span className="font-label-caps text-label-caps text-on-surface-variant mb-1 text-[10px] uppercase font-bold">Time</span>
            <span className="font-headline-md text-headline-md text-on-surface font-extrabold text-base">45s</span>
          </div>
          <div className="neo-concave p-3 rounded-xl flex flex-col items-center justify-center text-center">
            <span className="font-label-caps text-label-caps text-on-surface-variant mb-1 text-[10px] uppercase font-bold">Intensity</span>
            <span className="font-title-sm text-title-sm text-primary font-bold text-sm">High</span>
          </div>
        </div>
      </section>

      {/* Form Engine Feedback (Dark UI Contrast) */}
      <section className="bg-[#171c21] text-white rounded-3xl w-full p-6 relative overflow-hidden shadow-2xl border border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30 text-primary">
            <MaterialSymbol icon="memory" className="text-lg" />
          </div>
          <h3 className="font-title-sm text-title-sm text-white font-bold text-sm">Form Engine Feedback</h3>
        </div>
        <p className="font-body-base text-body-base text-gray-300 text-xs leading-relaxed border-l-2 border-primary pl-4">
          Excellent depth on squats. Keep your core tight during the concentric phase to maintain spinal neutrality.
        </p>
      </section>

      {/* Recovery Suggestion */}
      <section className="neo-convex w-full p-5 flex items-center justify-between rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-secondary">
            <MaterialSymbol icon="timer" fill className="text-xl" />
          </div>
          <div>
            <h4 className="font-title-sm text-title-sm text-on-surface font-bold text-sm">Recovery Suggestion</h4>
            <p className="font-body-base text-body-base text-on-surface-variant text-xs">Rest for 90 seconds</p>
          </div>
        </div>
        <div className="neo-concave px-3.5 py-1.5 rounded-lg">
          <span className="font-headline-md text-headline-md text-primary font-mono text-base font-extrabold">{formatRest(restSeconds)}</span>
        </div>
      </section>

      {/* Signature Quote */}
      <div className="text-center w-full py-1">
        <p className="font-accent-quote text-accent-quote text-tertiary italic text-xl" style={{ fontFamily: "'Caveat', cursive" }}>
          "Progress is the goal."
        </p>
      </div>

      {/* Action Buttons */}
      <div className="w-full flex flex-col gap-3 pt-2">
        <button 
          onClick={() => onSelectTab('workout')}
          className="w-full py-3.5 neo-button-primary font-body-bold text-sm font-bold flex items-center justify-center gap-2 rounded-2xl cursor-pointer active:scale-95 transition-transform"
        >
          <MaterialSymbol icon="play_arrow" className="text-xl" />
          Start Next Set
        </button>
        <button 
          onClick={() => onSelectTab('workout')}
          className="w-full py-3.5 neo-button-secondary font-body-bold text-sm font-bold flex items-center justify-center gap-2 rounded-2xl text-on-surface-variant hover:text-primary cursor-pointer active:scale-95 transition-transform"
        >
          <MaterialSymbol icon="stop_circle" className="text-xl" />
          Finish Workout
        </button>
      </div>
    </main>
  );
};
