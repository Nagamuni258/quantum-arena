import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { AuthView } from './views/AuthView';
import { DashboardView } from './views/DashboardView';
import { WorkoutView } from './views/WorkoutView';
import { AiFormFeedbackView } from './views/AiFormFeedbackView';
import { SetCompleteView } from './views/SetCompleteView';
import { NutritionView } from './views/NutritionView';
import { StepTrackerView } from './views/StepTrackerView';
import { RecipesView } from './views/RecipesView';
import { SupplementStoreView } from './views/SupplementStoreView';
import { SupplementAdviceView } from './views/SupplementAdviceView';
import { CheckoutView } from './views/CheckoutView';
import { AchievementsView } from './views/AchievementsView';
import { CheatMealView } from './views/CheatMealView';
import { ScannerView } from './views/ScannerView';
import { TabType, Exercise, Supplement, CartItem, Meal } from './types';
import { useAuth } from './contexts/AuthContext';
import { apiService } from './services/apiService';

export function App() {
  const { isLoading, isAuthenticated, logout } = useAuth();
  const [currentTab, setCurrentTabState] = useState<TabType>('login');
  const [waterIntake, setWaterIntake] = useState<number>(0);
  const [stepCount, setStepCount] = useState<number>(0);
  const [streakCount, setStreakCount] = useState<number>(0);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [dailySummary, setDailySummary] = useState<any>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Mobile Hardware Back Button Support (History Stack)
  useEffect(() => {
    window.history.replaceState({ tab: currentTab }, '', `#${currentTab}`);

    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.tab) {
        setCurrentTabState(event.state.tab as TabType);
      } else {
        setCurrentTabState(isAuthenticated ? 'dashboard' : 'login');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAuthenticated, currentTab]);

  // Redirect to dashboard if authenticated, or login if not authenticated
  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated && (currentTab === 'login' || currentTab === 'onboarding')) {
        setCurrentTabState('dashboard');
      } else if (!isAuthenticated && currentTab !== 'onboarding') {
        setCurrentTabState('login');
      }
    }
  }, [isLoading, isAuthenticated, currentTab]);

  const navigateToTab = (newTab: TabType) => {
    if (newTab !== currentTab) {
      window.history.pushState({ tab: newTab }, '', `#${newTab}`);
      setCurrentTabState(newTab);
    }
  };

  // Fetch initial data when user is authenticated
  const fetchInitialData = useCallback(async () => {
    if (!isAuthenticated) return;
    
    setIsLoadingData(true);
    try {
    const [profileData, summaryData, workoutData, activityData] = await Promise.all([
      apiService.fetchProfile().catch(() => null),
      apiService.fetchDailyNutrition().catch(() => null),
      apiService.fetchTodayWorkout().catch(() => []),
      apiService.fetchTodayActivity().catch(() => null),
    ]);

      if (profileData) {
        setProfile(profileData);
        if (profileData.dailyCalorieTarget) {
          // Use profile for target calculations
        }
      }

      if (summaryData) {
        setDailySummary(summaryData);
        setWaterIntake(summaryData.totalWaterMl ? summaryData.totalWaterMl / 1000 : 0);
      }

      if (workoutData && workoutData.length > 0) {
        setExercises(workoutData);
      }

      if (activityData) {
        setStepCount(activityData.stepCount || 0);
      }

      // Fetch step count from weekly activity stats
      try {
        const workoutStats = await apiService.fetchWorkoutStats().catch(() => null);
        if (workoutStats) {
          setStreakCount(workoutStats.currentStreak || 0);
        }
      } catch {}
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
    } finally {
      setIsLoadingData(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const handleToggleExerciseSet = (id: string) => {
    setExercises((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          const nextSets = e.completedSets >= e.sets ? 0 : e.completedSets + 1;
          if (nextSets === e.sets) {
            showToast(`Set completed for ${e.name}! 🎉`);
            navigateToTab('set-complete');
          }
          return { ...e, completedSets: nextSets };
        }
        return e;
      })
    );
  };

  const handleResetWorkout = () => {
    setExercises((prev) => prev.map((e) => ({ ...e, completedSets: 0 })));
    showToast('Workout sets reset!');
  };

  const handleAddWater = async () => {
    const newAmount = Math.min(4.0, +(waterIntake + 0.25).toFixed(2));
    setWaterIntake(newAmount);
    try {
      await apiService.logWater(250);
    } catch (err) {
      console.error('Failed to log water:', err);
    }
    showToast('+ 250ml Water logged! 💧');
  };

  const handleAddToCart = (supplement: Supplement) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.supplement.id === supplement.id);
      if (existing) {
        return prev.map((item) =>
          item.supplement.id === supplement.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { supplement, quantity: 1 }];
    });
    showToast(`Added ${supplement.name} to cart! 🛒`);
    navigateToTab('supplement-advice');
  };

   const handleClearCart = () => {
    setCart([]);
  };

  const isAuthScreen = currentTab === 'login' || currentTab === 'onboarding';

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-xs font-bold text-on-surface-variant animate-pulse">Loading FitAI...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col font-sans selection:bg-primary-container selection:text-on-primary">
      {!isAuthScreen && (
        <Header
          currentTab={currentTab}
          onSelectTab={navigateToTab}
          streakCount={streakCount}
        />
      )}

      {/* Main View Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 md:px-8 pt-3">
        {currentTab === 'login' && (
          <AuthView
            mode="login"
            onSelectTab={navigateToTab}
            onLoginSuccess={() => navigateToTab('dashboard')}
          />
        )}

        {currentTab === 'onboarding' && (
          <AuthView
            mode="onboarding"
            onSelectTab={navigateToTab}
            onLoginSuccess={() => navigateToTab('dashboard')}
          />
        )}

        {currentTab === 'dashboard' && (
          <DashboardView
            onSelectTab={navigateToTab}
            waterIntake={waterIntake}
            onAddWater={handleAddWater}
            stepCount={stepCount}
            streakCount={streakCount}
            profile={profile}
            dailySummary={dailySummary}
            exercises={exercises}
          />
        )}

        {currentTab === 'workout' && (
          <WorkoutView
            onSelectTab={navigateToTab}
            exercises={exercises}
            onToggleExerciseSet={handleToggleExerciseSet}
            onResetWorkout={handleResetWorkout}
          />
        )}

        {currentTab === 'ai-feedback' && (
          <AiFormFeedbackView onSelectTab={navigateToTab} />
        )}

        {currentTab === 'set-complete' && (
          <SetCompleteView onSelectTab={navigateToTab} />
        )}

        {currentTab === 'nutrition' && (
          <NutritionView
            onSelectTab={navigateToTab}
            waterIntake={waterIntake}
            onAddWater={handleAddWater}
            stepCount={stepCount}
            dailySummary={dailySummary}
            profile={profile}
            onMealLogged={fetchInitialData}
          />
        )}

        {currentTab === 'step-tracker' && (
          <StepTrackerView
            onSelectTab={navigateToTab}
            stepCount={stepCount}
          />
        )}

        {currentTab === 'recipes' && (
          <RecipesView onSelectTab={navigateToTab} />
        )}

        {currentTab === 'store' && (
          <SupplementStoreView
            onSelectTab={navigateToTab}
            cart={cart}
            onAddToCart={handleAddToCart}
            onClearCart={handleClearCart}
          />
        )}

        {currentTab === 'supplement-advice' && (
          <SupplementAdviceView onSelectTab={navigateToTab} />
        )}

        {currentTab === 'checkout' && (
          <CheckoutView
            onSelectTab={navigateToTab}
            cart={cart}
            onClearCart={handleClearCart}
            stepCount={stepCount}
          />
        )}

        {currentTab === 'achievements' && (
          <AchievementsView
            onSelectTab={navigateToTab}
            streakCount={streakCount}
          />
        )}

        {currentTab === 'cheat-meal' && (
          <CheatMealView
            onSelectTab={navigateToTab}
            onMealLogged={fetchInitialData}
          />
        )}

        {currentTab === 'scanner' && (
          <ScannerView onSelectTab={navigateToTab} />
        )}
      </main>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 neo-convex rounded-2xl px-5 py-3 text-xs font-bold text-primary shadow-2xl border border-white/60 animate-in slide-in-from-top-4 fade-in duration-200">
          {toastMessage}
        </div>
      )}

      {/* Bottom Navigation */}
      {!isAuthScreen && (
        <BottomNav
          currentTab={currentTab}
          onSelectTab={navigateToTab}
          cartCount={cart.reduce((a, c) => a + c.quantity, 0)}
        />
      )}
    </div>
  );
}

export default App;
