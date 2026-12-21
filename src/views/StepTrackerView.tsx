import React, { useEffect, useState } from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { TabType, StepOfferTier } from '../types';
import { apiService } from '../services/apiService';

interface StepTrackerViewProps {
  onSelectTab: (tab: TabType) => void;
  stepCount: number;
}

interface ActivityEntry {
  id: string;
  name: string;
  time: string;
  steps: number;
}

export const StepTrackerView: React.FC<StepTrackerViewProps> = ({ onSelectTab, stepCount }) => {
  const goalSteps = 10000;
  const progressPercent = Math.min(100, Math.round((stepCount / goalSteps) * 100));
  const [activityEntries, setActivityEntries] = useState<ActivityEntry[]>([]);
  const [distance, setDistance] = useState<string>('0 km');
  const [activeTime, setActiveTime] = useState<string>('0 min');
  const [caloriesBurned, setCaloriesBurned] = useState<number>(0);
  const [stepTiers, setStepTiers] = useState<StepOfferTier[]>([]);
  const [nextTier, setNextTier] = useState<StepOfferTier | null>(null);

  useEffect(() => {
    const loadActivity = async () => {
      try {
        const stats = await apiService.fetchWorkoutStats();
        setCaloriesBurned(stats.totalCalories || 0);

        // Get activity logs for step breakdown
        const history = await apiService.fetchWorkoutHistory(30);
        const walkingLogs = history.filter((h: any) => h.stepCount > 0);

        if (walkingLogs.length > 0) {
          const totalSteps = walkingLogs.reduce((sum: number, log: any) => sum + (log.stepCount || 0), 0);
          const dist = (totalSteps * 0.78) / 1000;
          setDistance(`${dist.toFixed(1)} km`);
          
          const totalActive = walkingLogs.reduce((sum: number, log: any) => sum + (log.durationMinutes || 0), 0);
          setActiveTime(`${totalActive} min`);

          const entries: ActivityEntry[] = walkingLogs.slice(0, 6).map((log: any, idx: number) => ({
            id: log._id || idx.toString(),
            name: log.workoutName || log.workoutType || 'Walking',
            time: new Date(log.startedAt || log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            steps: log.stepCount || 0,
          }));
          setActivityEntries(entries);
        }
      } catch (err) {
        console.error('Failed to load activity data:', err);
      }
    };
    loadActivity();
  }, [stepCount]);

  // Fetch step-based supplement offers whenever step count updates
  useEffect(() => {
    let cancelled = false;
    const loadStepOffers = async () => {
      try {
        const res = await apiService.fetchStepOffers(stepCount);
        if (!cancelled) {
          setStepTiers(res.tiers || []);
          setNextTier(res.nextTier || null);
        }
      } catch (err) {
        console.error('Failed to load step offers:', err);
      }
    };
    loadStepOffers();
    return () => { cancelled = true; };
  }, [stepCount]);

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300 max-w-4xl mx-auto">
      {/* Title Header */}
      <div className="flex justify-between items-end">
        <div>
          <span className="text-xs font-bold text-secondary uppercase tracking-wider">Activity Mapping</span>
          <h2 className="text-2xl md:text-3xl font-black text-on-surface">Step Tracker</h2>
        </div>
      </div>

      {/* Big Circular Step Gauge Card */}
      <section className="neo-convex rounded-3xl p-8 flex flex-col items-center justify-center space-y-6 text-center">
        <div className="relative w-48 h-48 flex items-center justify-center">
          <div className="absolute inset-0 neo-concave rounded-full"></div>
          <svg className="w-full h-full relative z-10" viewBox="0 0 100 100">
            <circle className="text-surface-variant stroke-current" cx="50" cy="50" r="42" strokeWidth="8" fill="transparent"></circle>
            <circle 
              className="text-primary stroke-current progress-ring__circle" 
              cx="50" cy="50" r="42" strokeWidth="8" fill="transparent"
              strokeDasharray="263.8"
              strokeDashoffset={263.8 - (263.8 * progressPercent) / 100}
              strokeLinecap="round"
            ></circle>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
            <span className="text-3xl font-black text-on-surface">{stepCount.toLocaleString()}</span>
            <span className="text-xs font-bold text-on-surface-variant uppercase">/ {goalSteps.toLocaleString()} steps</span>
          </div>
        </div>

        <div className="flex justify-around w-full max-w-md pt-2">
          <div className="neo-concave p-3.5 rounded-2xl flex-1 mx-1 text-center">
            <MaterialSymbol icon="distance" className="text-primary text-xl mb-1" />
            <span className="text-[10px] font-bold text-on-surface-variant uppercase block">Distance</span>
            <span className="text-sm font-extrabold text-on-surface">{distance}</span>
          </div>
          <div className="neo-concave p-3.5 rounded-2xl flex-1 mx-1 text-center">
            <MaterialSymbol icon="schedule" className="text-secondary text-xl mb-1" />
            <span className="text-[10px] font-bold text-on-surface-variant uppercase block">Active Time</span>
            <span className="text-sm font-extrabold text-on-surface">{activeTime}</span>
          </div>
          <div className="neo-concave p-3.5 rounded-2xl flex-1 mx-1 text-center">
            <MaterialSymbol icon="local_fire_department" fill className="text-amber-500 text-xl mb-1" />
            <span className="text-[10px] font-bold text-on-surface-variant uppercase block">Calories</span>
            <span className="text-sm font-extrabold text-on-surface">{caloriesBurned} kcal</span>
          </div>
        </div>
      </section>

      {/* Step-Based Supplement Offers */}
      <section className="neo-convex rounded-3xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Offers Earned by Steps</h3>
          <button
            onClick={() => onSelectTab('store')}
            className="neo-button-secondary text-[10px] font-extrabold px-3 py-1.5 rounded-xl text-primary active:scale-95"
          >
            Go to Store
          </button>
        </div>
        <p className="text-xs text-on-surface-variant -mt-2">
          Walk or run to unlock supplement discounts. Offers apply automatically at checkout.
        </p>

        {stepTiers.length === 0 ? (
          <div className="text-center py-4 text-xs text-on-surface-variant font-bold neo-concave rounded-2xl p-4">
            Loading step rewards...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stepTiers.map((tier) => (
              <div
                key={tier.code}
                className={`neo-concave p-4 rounded-2xl flex items-center justify-between gap-3 border-l-4 ${
                  tier.earned ? 'border-emerald-500' : 'border-transparent opacity-60'
                }`}
              >
                <div>
                  <h4 className="text-xs font-black text-on-surface flex items-center gap-1.5">
                    {tier.earned ? '🎁' : '🔒'} {tier.code}
                  </h4>
                  <p className="text-[10px] text-on-surface-variant mt-0.5">{tier.description}</p>
                  {!tier.earned && tier.stepsRemaining > 0 && (
                    <p className="text-[10px] font-bold text-secondary mt-0.5">
                      {tier.stepsRemaining.toLocaleString()} steps to go
                    </p>
                  )}
                </div>
                <span className={`text-sm font-black shrink-0 ${tier.earned ? 'text-emerald-600' : 'text-on-surface-variant'}`}>
                  {tier.value}%
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Next Tier Progress */}
        {nextTier && nextTier.stepsRemaining > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-[11px] font-extrabold text-on-surface-variant">
              <span>Next reward: {nextTier.code} ({nextTier.value}% off)</span>
              <span>{Math.min(100, Math.round((stepCount / nextTier.requiredSteps) * 100))}%</span>
            </div>
            <div className="h-2.5 neo-concave rounded-full overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-secondary to-primary transition-all duration-500"
                style={{ width: `${Math.min(100, (stepCount / nextTier.requiredSteps) * 100)}%` }}
              ></div>
            </div>
          </div>
        )}
      </section>

      {/* Hourly Walking Activity Timeline */}
      <section className="neo-convex rounded-3xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Today's Walk Timeline</h3>
        
        {activityEntries.length === 0 ? (
          <div className="text-center py-4 text-xs text-on-surface-variant font-bold">
            No step data logged yet. Start by logging a walk or workout!
          </div>
        ) : (
          <div className="space-y-3">
            {activityEntries.map((entry) => (
              <div key={entry.id} className="neo-concave p-3.5 rounded-2xl flex justify-between items-center text-xs">
                <div className="flex items-center gap-3">
                  <MaterialSymbol icon="directions_walk" className="text-amber-500 text-xl" />
                  <div>
                    <h4 className="font-bold text-on-surface">{entry.name}</h4>
                    <p className="text-[11px] text-on-surface-variant">{entry.time}</p>
                  </div>
                </div>
                <span className="font-extrabold text-primary">{entry.steps.toLocaleString()} steps</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default StepTrackerView;
