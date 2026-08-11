import React, { useEffect, useState } from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { TabType, Exercise } from '../types';
import { apiService } from '../services/apiService';

interface DashboardViewProps {
  onSelectTab: (tab: TabType) => void;
  waterIntake: number;
  onAddWater: () => void;
  stepCount: number;
  streakCount: number;
  profile?: any;
  dailySummary?: any;
  exercises: Exercise[];
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onSelectTab,
  waterIntake,
  onAddWater,
  stepCount,
  streakCount,
  profile,
  dailySummary,
  exercises,
}) => {
  const [dailyCalories, setDailyCalories] = useState<number>(0);
  const [calorieTarget, setCalorieTarget] = useState<number>(2400);
  const [activeMinutes, setActiveMinutes] = useState<number>(0);
  const [workoutStats, setWorkoutStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const stats = await apiService.fetchWorkoutStats();
        setWorkoutStats(stats);
        setActiveMinutes(stats.totalDuration || 0);
      } catch (err) {
        console.error('Failed to load workout stats:', err);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (dailySummary) {
      setDailyCalories(dailySummary.totalCalories || 0);
    }
    if (profile) {
      setCalorieTarget(profile.dailyCalorieTarget || 2400);
    }
  }, [dailySummary, profile]);

  const caloriePercent = Math.min(100, Math.round((dailyCalories / calorieTarget) * 100));
  const activePercent = Math.min(100, Math.round((activeMinutes / 60) * 100));

  const completedExercises = exercises.filter(e => e.completedSets === e.sets).length;
  const totalExercises = exercises.length;
  const workoutName = dailySummary?.mealLogs?.[0]?.mealName || 'Full Body Strength';

  return (
    <div className="space-y-xl pb-[100px] animate-in fade-in duration-300">
      {/* Motivational Quote */}
      <div className="text-center w-full px-md pt-2">
        <p className="font-accent-quote text-accent-quote text-primary italic text-3xl font-semibold" style={{ fontFamily: "'Caveat', cursive" }}>
          "Your only limit is you"
        </p>
      </div>

      {/* Progress Overview (Bento Grid) */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
        {/* Daily Calories Ring */}
        <div 
          onClick={() => onSelectTab('nutrition')}
          className="neo-convex rounded-xl p-lg flex flex-col items-center justify-center gap-sm aspect-square cursor-pointer active:scale-95 transition-transform"
        >
          <h2 className="font-title-sm text-title-sm text-on-surface-variant text-center text-sm font-semibold">Calories (Goal Weight)</h2>
          <div className="relative w-24 h-24 neo-concave rounded-full p-xs flex items-center justify-center">
            <svg className="w-full h-full" viewBox="0 0 100 100">
              <circle className="text-surface-variant stroke-current" cx="50" cy="50" fill="transparent" r="40" strokeWidth="8"></circle>
              <circle className="text-secondary stroke-current progress-ring__circle" cx="50" cy="50" fill="transparent" r="40" strokeDasharray="251.2" strokeDashoffset={251.2 - (251.2 * caloriePercent) / 100} strokeLinecap="round" strokeWidth="8"></circle>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center flex-col">
              <span className="font-body-bold text-body-bold text-on-surface text-base font-semibold">{dailyCalories || '—'}</span>
              <span className="text-[10px] text-on-surface-variant">/{calorieTarget}</span>
            </div>
          </div>
        </div>

        {/* Active Minutes Ring */}
        <div 
          onClick={() => onSelectTab('workout')}
          className="neo-convex rounded-xl p-lg flex flex-col items-center justify-center gap-sm aspect-square cursor-pointer active:scale-95 transition-transform"
        >
          <h2 className="font-title-sm text-title-sm text-on-surface-variant text-center text-sm font-semibold">Active Mins</h2>
          <div className="relative w-24 h-24 neo-concave rounded-full p-xs flex items-center justify-center">
            <svg className="w-full h-full" viewBox="0 0 100 100">
              <circle className="text-surface-variant stroke-current" cx="50" cy="50" fill="transparent" r="40" strokeWidth="8"></circle>
              <circle className="text-primary stroke-current progress-ring__circle" cx="50" cy="50" fill="transparent" r="40" strokeDasharray="251.2" strokeDashoffset={251.2 - (251.2 * activePercent) / 100} strokeLinecap="round" strokeWidth="8"></circle>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center flex-col">
              <span className="font-body-bold text-body-bold text-on-surface text-base font-semibold">{activeMinutes || 0}</span>
              <span className="text-[10px] text-on-surface-variant">/60</span>
            </div>
          </div>
        </div>

        {/* Streak Card */}
        <div 
          onClick={() => onSelectTab('achievements')}
          className="neo-convex rounded-xl p-lg flex flex-col items-center justify-center gap-sm col-span-2 md:col-span-2 cursor-pointer active:scale-98 transition-transform"
        >
          <div className="w-12 h-12 rounded-full neo-concave flex items-center justify-center text-tertiary-container mb-xs">
            <MaterialSymbol icon="local_fire_department" fill className="text-amber-500 text-3xl" />
          </div>
          <h2 className="font-title-sm text-title-sm text-on-surface-variant text-sm font-semibold">Current Streak</h2>
          <div className="flex items-end gap-xs">
            <span className="font-display-lg text-display-lg text-on-surface text-4xl font-extrabold">{streakCount}</span>
            <span className="font-body-base text-body-base text-on-surface-variant mb-1 text-sm">Days</span>
          </div>
          <p className="font-label-caps text-label-caps text-primary mt-2 text-xs font-bold tracking-wider">KEEP IT UP!</p>
        </div>

        {/* AI Food Scanner Card */}
        <div
          onClick={() => onSelectTab('scanner')}
          className="neo-convex rounded-xl p-lg flex flex-col items-center justify-center gap-sm col-span-2 md:col-span-2 cursor-pointer active:scale-95 transition-transform"
        >
          <div className="w-12 h-12 rounded-full neo-concave flex items-center justify-center text-primary mb-xs">
            <MaterialSymbol icon="camera_alt" fill className="text-amber-500 text-2xl" />
          </div>
          <h2 className="font-title-sm text-title-sm text-on-surface-variant text-sm font-semibold">AI Food Scanner</h2>
          <p className="text-xs text-on-surface-variant text-center">
            Scan your meals for instant nutrition analysis
          </p>
          <div className="w-7 h-7 rounded-full neo-concave flex items-center justify-center text-secondary mt-1">
            <span className="font-body-bold text-[10px] text-on-surface font-extrabold">AI</span>
          </div>
        </div>
      </section>

      {/* Quick Interactive Tracker Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
        <div className="neo-convex rounded-xl p-lg flex items-center justify-between">
          <div className="flex items-center gap-md">
            <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-sky-500">
              <MaterialSymbol icon="water_drop" fill className="text-xl" />
            </div>
            <div>
              <h3 className="font-title-sm text-title-sm text-on-surface text-sm font-bold">Hydration Tracker</h3>
              <p className="font-body-base text-body-base text-on-surface-variant text-xs">{waterIntake.toFixed(2)} / 3.00 L</p>
            </div>
          </div>
          <button 
            onClick={onAddWater}
            className="neo-button-primary px-3 py-1.5 rounded-lg text-xs font-bold"
          >
            + 250ml
          </button>
        </div>

        <div className="neo-convex rounded-xl p-lg flex items-center justify-between">
          <div className="flex items-center gap-md">
            <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-emerald-600">
              <MaterialSymbol icon="directions_walk" className="text-xl" />
            </div>
            <div>
              <h3 className="font-title-sm text-title-sm text-on-surface text-sm font-bold">Steps Counter</h3>
              <p className="font-body-base text-body-base text-on-surface-variant text-xs">{stepCount.toLocaleString()} / 10,000 steps</p>
            </div>
          </div>
          <span className="font-label-caps text-label-caps text-secondary font-bold text-xs bg-secondary-container/30 px-2.5 py-1 rounded-full">
            {Math.round((stepCount / 10000) * 100)}%
          </span>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
        {/* Today's Workout */}
        <div className="neo-convex rounded-xl p-lg flex flex-col gap-md">
          <div className="flex justify-between items-start">
            <div>
              <span className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-1 block text-xs font-bold tracking-wider">Today's Workout</span>
              <h3 className="font-headline-md text-headline-md text-on-surface text-xl font-extrabold">
                {exercises.length > 0 ? 'Continue Training' : 'No Workout Today'}
              </h3>
              {exercises.length > 0 && (
                <p className="font-body-base text-body-base text-on-surface-variant text-xs mt-1">
                  {completedExercises} of {totalExercises} exercises completed
                </p>
              )}
            </div>
            <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-primary">
              <MaterialSymbol icon="fitness_center" className="text-xl" />
            </div>
          </div>

          {exercises.length > 0 && (
            <>
              <div className="flex gap-md mb-lg">
                <div className="neo-concave px-md py-sm rounded-lg flex items-center gap-2 text-xs font-bold">
                  <MaterialSymbol icon="schedule" className="text-outline text-sm" />
                  <span className="font-body-bold text-body-bold text-on-surface-variant">{exercises.length * 10} min</span>
                </div>
                <div className="neo-concave px-md py-sm rounded-lg flex items-center gap-2 text-xs font-bold">
                  <MaterialSymbol icon="local_fire_department" className="text-amber-500 text-sm" />
                  <span className="font-body-bold text-body-bold text-on-surface-variant">{exercises ? (exercises.length * 50) : '—'} kcal</span>
                </div>
              </div>

              <button 
                onClick={() => onSelectTab('ai-feedback')}
                className="w-full py-3.5 rounded-xl neo-button-primary font-body-bold text-body-bold mt-sm text-sm font-bold cursor-pointer flex items-center justify-center gap-2 shadow-lg"
              >
                <MaterialSymbol icon="videocam" className="text-lg" />
                START AI WORKOUT (LIVE CAMERA)
              </button>
            </>
          )}

          {exercises.length === 0 && (
            <button 
              onClick={() => onSelectTab('ai-feedback')}
              className="w-full py-3.5 rounded-xl neo-button-primary font-body-bold text-body-bold mt-sm text-sm font-bold cursor-pointer flex items-center justify-center gap-2 shadow-lg"
            >
              <MaterialSymbol icon="videocam" className="text-lg" />
              START AI WORKOUT (LIVE CAMERA)
            </button>
          )}
        </div>

        {/* Next Meal */}
        <div className="neo-convex rounded-xl p-lg flex flex-col gap-md">
          <div className="flex justify-between items-start">
            <div>
              <span className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-1 block text-xs font-bold tracking-wider">Next Meal</span>
              <h3 className="font-headline-md text-headline-md text-on-surface text-xl font-extrabold">
                {dailySummary?.nextMeal?.name || 'Log Your Meals'}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-secondary">
              <MaterialSymbol icon="restaurant_menu" className="text-xl" />
            </div>
          </div>

          {dailySummary?.nextMeal ? (
            <div className="flex gap-4">
              <div className="flex flex-col neo-concave px-4 py-2 rounded-lg flex-1 items-center">
                <span className="font-label-caps text-label-caps text-on-surface-variant text-[10px] uppercase font-bold">PROTEIN (GOAL)</span>
                <span className="font-body-bold text-body-bold text-on-surface text-base font-bold">{dailySummary.nextMeal.protein || 0}g</span>
              </div>
              <div className="flex flex-col neo-concave px-4 py-2 rounded-lg flex-1 items-center">
                <span className="font-label-caps text-label-caps text-on-surface-variant text-[10px] uppercase font-bold">CARBS (GOAL)</span>
                <span className="font-body-bold text-body-bold text-on-surface text-base font-bold">{dailySummary.nextMeal.carbs || 0}g</span>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => onSelectTab('nutrition')}
              className="w-full py-2 rounded-lg neo-button-secondary text-xs font-bold cursor-pointer"
            >
              Log a Meal
            </button>
          )}
        </div>
      </section>
    </div>
  );
};

export default DashboardView;
