import React, { useState } from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { Exercise, TabType } from '../types';

interface WorkoutViewProps {
  onSelectTab: (tab: TabType) => void;
  exercises: Exercise[];
  onToggleExerciseSet: (id: string) => void;
  onResetWorkout: () => void;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  onSelectTab,
  exercises,
  onToggleExerciseSet,
  onResetWorkout,
}) => {
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const completedCount = exercises.filter(e => e.completedSets === e.sets).length;
  const isAllDone = completedCount === exercises.length;

  return (
    <div className="space-y-lg pb-[100px] animate-in fade-in duration-300">
      {/* Header */}
      <div className="mb-md">
        <h2 className="font-display-lg text-display-lg text-3xl md:text-4xl font-extrabold text-on-surface">Daily Training</h2>
        <p className="font-accent-quote text-accent-quote text-tertiary mt-1 text-2xl" style={{ fontFamily: "'Caveat', cursive" }}>
          "Push harder than yesterday." - Forge
        </p>
      </div>

      {/* Adaptive Plan & Stats Grid */}
      <div className="grid grid-cols-4 md:grid-cols-12 gap-gutter">
        {/* Adaptive Plan Card */}
        <section className="col-span-4 md:col-span-8 neo-convex rounded-xl p-lg flex flex-col justify-between relative overflow-hidden">
          <div className="z-10">
            <div className="flex justify-between items-start mb-md">
              <div>
                <span className="font-label-caps text-label-caps text-secondary uppercase mb-1 block text-xs font-bold tracking-wider">Adaptive Plan</span>
                <h3 className="font-headline-md text-headline-md text-on-surface text-xl font-bold">Full Body Strength</h3>
              </div>
              <MaterialSymbol icon="fitness_center" fill className="text-primary text-3xl" />
            </div>

            <div className="flex gap-md mb-lg">
              <div className="neo-concave px-md py-sm rounded-lg flex items-center gap-2 text-xs font-bold">
                <MaterialSymbol icon="schedule" className="text-outline text-sm" />
                <span className="font-body-bold text-body-bold text-on-surface-variant">45 min</span>
              </div>
              <div className="neo-concave px-md py-sm rounded-lg flex items-center gap-2 text-xs font-bold">
                <MaterialSymbol icon="local_fire_department" className="text-amber-500 text-sm" />
                <span className="font-body-bold text-body-bold text-on-surface-variant">320 kcal</span>
              </div>
            </div>
          </div>

          {/* AI Viewport Box */}
          <div 
            onClick={() => onSelectTab('ai-feedback')}
            className="ai-viewport rounded-xl h-44 w-full mt-4 relative overflow-hidden flex flex-col items-center justify-center border border-primary/30 cursor-pointer group shadow-lg"
          >
            <img 
              alt="AI Skeleton 3D"
              className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-screen group-hover:scale-105 transition-transform duration-300"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAbcHIAYgd_EmEGEGaeSGeAYTBMJNMahqStj_ztdJfvRu6CujkrV9z8Qn4txyt6d621ne2Bnwl4DdvkTaov46Bh6_Q9n0qDxC0ucD1iCqEb78NzM15iGWNPfyt9qnJ8bu4BG5sgR1q4cjhZPVwTlRCYRiDCwxkniNS5Zd1H1udOKVn5eBuJ7vFq_40UNYrgcBgw8v74nfCD-YWfH_PujqEutZ7YQYWvEayYjGsqsu0PIZi2P1LEmtv8" 
            />
            <div className="z-10 flex flex-col items-center p-3 text-center space-y-2">
              <MaterialSymbol icon="center_focus_strong" fill className="text-cyan-400 text-4xl animate-pulse" />
              <span className="font-label-caps text-cyan-300 text-xs font-black tracking-widest uppercase">
                AI POSE TRACKER MODEL ACTIVE
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectTab('ai-feedback');
                }}
                className="neo-button-primary px-6 py-2.5 rounded-full text-xs font-black flex items-center gap-2 shadow-2xl hover:scale-105 transition mt-1"
              >
                <MaterialSymbol icon="videocam" className="text-base" />
                START LIVE AI CAMERA MODEL
              </button>
            </div>
          </div>
        </section>

        {/* Stats / Quick Info */}
        <div className="col-span-4 md:col-span-4 grid grid-cols-2 md:grid-cols-1 gap-gutter">
          {/* Circular Progress */}
          <div className="neo-convex rounded-xl p-lg flex flex-col justify-center items-center">
            <div className="neo-concave w-20 h-20 rounded-full flex items-center justify-center mb-sm relative">
              <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path className="text-surface-variant" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="100, 100" strokeWidth="3"></path>
                <path className="text-primary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="75, 100" strokeLinecap="round" strokeWidth="3"></path>
              </svg>
              <span className="font-title-sm text-title-sm text-primary font-bold text-base">75%</span>
            </div>
            <span className="font-body-bold text-body-bold text-on-surface-variant text-center text-xs font-bold">Weekly Goal</span>
          </div>

          {/* Titan Rank */}
          <div className="neo-convex rounded-xl p-lg flex flex-col justify-center items-center">
            <MaterialSymbol icon="military_tech" fill className="text-tertiary text-4xl mb-1" />
            <span className="font-headline-md text-headline-md text-on-surface font-extrabold text-lg">Lv. 12</span>
            <span className="font-label-caps text-label-caps text-on-surface-variant mt-1 text-xs uppercase font-bold tracking-wider">Titan Rank</span>
          </div>
        </div>
      </div>

      {/* Exercise List */}
      <section className="mt-md">
        <div className="flex justify-between items-end mb-md">
          <h3 className="font-title-sm text-title-sm text-on-surface font-bold text-base">Circuit 1</h3>
          <span 
            onClick={onResetWorkout}
            className="font-label-caps text-label-caps text-primary cursor-pointer hover:opacity-80 text-xs font-bold"
          >
            Reset
          </span>
        </div>

        <div className="flex flex-col gap-md">
          {exercises.map((item) => {
            const isDone = item.completedSets === item.sets;
            return (
              <div 
                key={item.id}
                className="neo-convex rounded-xl p-md flex items-center justify-between active:scale-[0.99] transition-transform cursor-pointer"
              >
                <div className="flex items-center gap-md">
                  <div className="w-12 h-12 rounded-lg neo-concave flex items-center justify-center text-primary font-title-sm text-title-sm font-extrabold text-sm">
                    {item.completedSets > 0 ? `${item.completedSets}x` : `${item.sets}x`}
                  </div>
                  <div>
                    <h4 className="font-body-bold text-body-bold text-on-surface font-bold text-sm">{item.name}</h4>
                    <p className="font-body-base text-body-base text-on-surface-variant text-xs">{item.targetReps} • {item.restSeconds}s rest</p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  {item.hasAiForm && (
                    <span 
                      onClick={() => onSelectTab('ai-feedback')}
                      className="bg-primary-container text-on-primary-container font-label-caps text-label-caps px-2 py-1 rounded-full text-[10px] flex items-center gap-1 cursor-pointer hover:opacity-80 font-bold"
                    >
                      <MaterialSymbol icon="videocam" className="text-[12px]" />
                      <MaterialSymbol icon="smart_toy" className="text-[12px]" />
                      Form AI
                    </span>
                  )}
                  <button 
                    onClick={() => onToggleExerciseSet(item.id)}
                    className="w-6 h-6 neo-concave rounded flex items-center justify-center mt-1 text-primary cursor-pointer active:scale-90 transition-transform"
                  >
                    {isDone && <MaterialSymbol icon="check" className="text-[16px] font-bold" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Primary Action Button */}
      <div className="mt-xl mb-xl flex justify-center pt-2">
        <button 
          onClick={() => {
            if (isAllDone) {
              setShowCompletionModal(true);
            } else {
              onSelectTab('ai-feedback');
            }
          }}
          className="neo-button-primary text-on-primary font-headline-md text-headline-md px-12 py-4 rounded-full flex items-center gap-sm transition-all duration-150 w-full md:w-auto justify-center cursor-pointer font-bold text-lg active:scale-95"
        >
          <MaterialSymbol icon="play_arrow" fill className="text-2xl" />
          {isAllDone ? 'Workout Complete! Claim XP' : 'Start Workout'}
        </button>
      </div>

      {/* Completion Modal */}
      {showCompletionModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="neo-convex rounded-3xl p-6 max-w-sm w-full text-center space-y-4 animate-in zoom-in-95 duration-200">
            <MaterialSymbol icon="military_tech" fill className="text-amber-500 text-5xl mx-auto" />
            <h3 className="text-2xl font-black text-on-surface">Workout Complete! 🎉</h3>
            <p className="text-xs text-on-surface-variant">
              You completed all exercises and earned 350 XP + 1 Streak Day.
            </p>
            <button
              onClick={() => {
                setShowCompletionModal(false);
                onSelectTab('achievements');
              }}
              className="w-full neo-button-primary py-3 rounded-xl font-bold text-xs"
            >
              Claim Rewards & View Rank
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
