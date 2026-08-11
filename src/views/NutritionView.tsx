import React, { useState, useEffect } from 'react';
import { 
  Utensils, 
  Droplets, 
  Footprints, 
  Plus, 
  Flame, 
  Apple, 
  PieChart,
  CheckCircle2
} from 'lucide-react';
import { Meal, TabType } from '../types';
import { apiService } from '../services/apiService';

interface NutritionViewProps {
  onSelectTab: (tab: TabType) => void;
  waterIntake: number;
  onAddWater: () => void;
  stepCount: number;
  dailySummary?: any;
  profile?: any;
  onMealLogged: () => void;
}

export const NutritionView: React.FC<NutritionViewProps> = ({
  onSelectTab,
  waterIntake,
  onAddWater,
  stepCount,
  dailySummary,
  profile,
  onMealLogged,
}) => {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddMeal, setShowAddMeal] = useState(false);
  const [newMealName, setNewMealName] = useState('');
  const [newMealCalories, setNewMealCalories] = useState('400');
  const [newMealProtein, setNewMealProtein] = useState('30');

  useEffect(() => {
    if (dailySummary) {
      const mealLogs = dailySummary.mealLogs || [];
      const mapped: Meal[] = mealLogs.map((log: any) => ({
        id: log._id || log.id,
        name: log.mealName,
        time: new Date(log.loggedAt || log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        calories: log.totalCalories,
        protein: log.totalProtein,
        carbs: log.totalCarbs,
        fats: log.totalFat,
        category: log.mealType as any,
      }));
      setMeals(mapped);
    }
  }, [dailySummary]);

  const totalCalories = meals.reduce((acc, m) => acc + m.calories, 0);
  const totalProtein = meals.reduce((acc, m) => acc + m.protein, 0);
  const totalCarbs = meals.reduce((acc, m) => acc + m.carbs, 0);
  const totalFats = meals.reduce((acc, m) => acc + m.fats, 0);

  const calorieTarget = profile?.dailyCalorieTarget || 2400;
  const proteinTarget = profile?.proteinTargetG || 180;
  const carbTarget = profile?.carbTargetG || 220;
  const fatTarget = profile?.fatTargetG || 70;
  const waterTarget = profile?.waterTargetL || 3.0;

  const handleAddMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMealName.trim()) return;

    try {
      await apiService.logMeal({
        mealType: 'lunch',
        mealName: newMealName,
        items: [{
          name: newMealName,
          quantity: 1,
          unit: 'serving',
          calories: parseInt(newMealCalories) || 300,
          protein: parseInt(newMealProtein) || 25,
          carbs: 35,
          fat: 10,
        }],
        totalCalories: parseInt(newMealCalories) || 300,
        totalProtein: parseInt(newMealProtein) || 25,
        totalCarbs: 35,
        totalFat: 10,
        source: 'manual',
      });
      onMealLogged();
    } catch (err) {
      console.error('Failed to log meal:', err);
    }

    setNewMealName('');
    setShowAddMeal(false);
  };

  const handleDeleteMeal = async (id: string) => {
    try {
      await apiService.deleteMeal(id);
      setMeals(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      console.error('Failed to delete meal:', err);
    }
  };

  const totalWaterL = waterIntake || 0;
  const waterPercent = Math.min(100, Math.round((totalWaterL / waterTarget) * 100));

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Title */}
      <div className="flex justify-between items-end">
        <div>
          <span className="text-xs font-bold text-secondary uppercase tracking-wider">Nutrition & Energy Balance</span>
          <h2 className="text-2xl md:text-3xl font-black text-on-surface">Daily Fuel Tracker</h2>
        </div>
        <button
          onClick={() => setShowAddMeal(true)}
          className="neo-button-primary text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Log Meal
        </button>
      </div>

      {/* Macros Overview Cards */}
      <section className="neo-convex rounded-2xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <span className="text-xs font-bold text-on-surface-variant uppercase">Total Energy Intake</span>
            <h3 className="text-3xl font-black text-on-surface">{totalCalories} <span className="text-sm font-semibold text-on-surface-variant">/ {calorieTarget} kcal</span></h3>
          </div>
          <div className="w-12 h-12 rounded-full neo-concave flex items-center justify-center text-primary">
            <PieChart className="w-6 h-6" />
          </div>
        </div>

        {/* Macro Bars */}
        <div className="space-y-3 pt-2">
          {/* Protein */}
          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span className="text-on-surface">Protein Target</span>
              <span className="text-primary">{totalProtein}g / {proteinTarget}g</span>
            </div>
            <div className="h-3 w-full neo-concave rounded-full overflow-hidden p-0.5">
              <div 
                className="h-full bg-primary rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, (totalProtein / proteinTarget) * 100)}%` }}
              ></div>
            </div>
          </div>

          {/* Carbs */}
          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span className="text-on-surface">Carbohydrates</span>
              <span className="text-secondary">{totalCarbs}g / {carbTarget}g</span>
            </div>
            <div className="h-3 w-full neo-concave rounded-full overflow-hidden p-0.5">
              <div 
                className="h-full bg-secondary rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, (totalCarbs / carbTarget) * 100)}%` }}
              ></div>
            </div>
          </div>

          {/* Fat */}
          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span className="text-on-surface">Fats</span>
              <span className="text-tertiary">{totalFats}g / {fatTarget}g</span>
            </div>
            <div className="h-3 w-full neo-concave rounded-full overflow-hidden p-0.5">
              <div 
                className="h-full bg-tertiary rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, (totalFats / fatTarget) * 100)}%` }}
              ></div>
            </div>
          </div>
        </div>
      </section>

      {/* Hydration Tracker */}
      <section className="neo-convex rounded-2xl p-6 space-y-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Droplets className="w-5 h-5 text-sky-500 fill-current" />
            <h3 className="font-bold text-on-surface">Water Intake</h3>
          </div>
          <span className="text-xs font-bold text-on-surface-variant">{totalWaterL.toFixed(2)} / {waterTarget.toFixed(1)} L</span>
        </div>
        <div className="h-3 w-full neo-concave rounded-full overflow-hidden p-0.5">
          <div 
            className="h-full bg-sky-500 rounded-full transition-all duration-500" 
            style={{ width: `${waterPercent}%` }}
          ></div>
        </div>
        <button 
          onClick={onAddWater}
          className="w-full py-2 neo-button-primary rounded-lg text-xs font-bold flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add 250ml
        </button>
      </section>

      {/* Meals Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Today's Meals ({meals.length})</h3>
        <div className="flex gap-1 text-xs">
          <span className="neo-concave px-2.5 py-1 rounded-full">{stepCount.toLocaleString()} steps</span>
        </div>
      </div>

      {/* Meals List */}
      {meals.length === 0 ? (
        <div className="neo-concave rounded-xl p-6 text-center text-xs text-on-surface-variant font-bold">
          No meals logged today. Start by adding a meal!
        </div>
      ) : (
        <div className="space-y-3">
          {meals.map((meal) => (
            <div key={meal.id} className="neo-convex rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full neo-concave flex items-center justify-center text-amber-500">
                  <Utensils className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-on-surface text-sm">{meal.name}</h4>
                  <p className="text-xs text-on-surface-variant">{meal.time}</p>
                  <div className="flex gap-3 text-xs text-on-surface-variant mt-1">
                    <span>{meal.protein}g P</span>
                    <span>{meal.carbs}g C</span>
                    <span>{meal.fats}g F</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-primary text-sm">{meal.calories} kcal</span>
                <button
                  onClick={() => handleDeleteMeal(meal.id)}
                  className="text-red-400 hover:text-red-600 text-xs font-bold"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Meal Modal */}
      {showAddMeal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form 
            onSubmit={handleAddMeal}
            className="neo-convex rounded-2xl p-6 max-w-md w-full space-y-4 animate-in zoom-in-95 duration-200"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black text-on-surface">Log New Meal</h3>
              <button
                type="button"
                onClick={() => setShowAddMeal(false)}
                className="w-8 h-8 rounded-full neo-button-secondary flex items-center justify-center text-on-surface"
              >
                <Plus className="w-4 h-4 rotate-45" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-on-surface-variant block mb-1">Meal Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Grilled Chicken Salad"
                value={newMealName}
                onChange={(e) => setNewMealName(e.target.value)}
                className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Calories</label>
                <input
                  type="number"
                  value={newMealCalories}
                  onChange={(e) => setNewMealCalories(e.target.value)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-on-surface-variant block mb-1">Protein (g)</label>
                <input
                  type="number"
                  value={newMealProtein}
                  onChange={(e) => setNewMealProtein(e.target.value)}
                  className="w-full neo-concave p-3 rounded-xl text-xs text-on-surface bg-background border-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddMeal(false)}
                className="w-1/2 neo-button-secondary py-3 rounded-xl font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-1/2 neo-button-primary text-white font-bold text-xs py-3 rounded-xl shadow-lg"
              >
                Save Meal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default NutritionView;
