// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\services\nutritionService.js
import { NutritionLog, UserProfile, Recipe } from '../models/index.js';
import { profileService } from './profileService.js';

class NutritionService {
  // Log a meal
  async logMeal(userId, mealData) {
    const profile = await UserProfile.findOne({ userId });
    const targets = profile ? profileService.calculateMacroTargets(profile) : null;

    const nutritionLog = new NutritionLog({
      userId,
      mealType: mealData.mealType,
      mealName: mealData.mealName,
      items: mealData.items,
      loggedAt: mealData.loggedAt || new Date(),
      source: mealData.source || 'manual',
      recipeId: mealData.recipeId,
      notes: mealData.notes,
      waterMl: mealData.waterMl || 0,
    });

    await nutritionLog.save();

    // Return with progress info
    const dailySummary = await this.getDailySummary(userId, nutritionLog.loggedAt);

    return {
      log: nutritionLog,
      dailyProgress: this.calculateDailyProgress(dailySummary, targets),
    };
  }

  // Get daily summary
  async getDailySummary(userId, date = new Date()) {
    return NutritionLog.getDailySummary(userId, date);
  }

  // Get weekly summary
  async getWeeklySummary(userId, weekStart = null) {
    const start = weekStart || new Date();
    start.setDate(start.getDate() - start.getDay()); // Sunday
    return NutritionLog.getWeeklySummary(userId, start);
  }

  // Calculate daily progress against targets
  calculateDailyProgress(summary, targets) {
    if (!targets) return null;

    return {
      calories: {
        consumed: summary.totalCalories,
        target: targets.dailyCalorieTarget,
        remaining: Math.max(0, targets.dailyCalorieTarget - summary.totalCalories),
        percent: Math.min(100, Math.round((summary.totalCalories / targets.dailyCalorieTarget) * 100)),
      },
      protein: {
        consumed: summary.totalProtein,
        target: targets.proteinTargetG,
        remaining: Math.max(0, targets.proteinTargetG - summary.totalProtein),
        percent: Math.min(100, Math.round((summary.totalProtein / targets.proteinTargetG) * 100)),
      },
      carbs: {
        consumed: summary.totalCarbs,
        target: targets.carbTargetG,
        remaining: Math.max(0, targets.carbTargetG - summary.totalCarbs),
        percent: Math.min(100, Math.round((summary.totalCarbs / targets.carbTargetG) * 100)),
      },
      fat: {
        consumed: summary.totalFat,
        target: targets.fatTargetG,
        remaining: Math.max(0, targets.fatTargetG - summary.totalFat),
        percent: Math.min(100, Math.round((summary.totalFat / targets.fatTargetG) * 100)),
      },
      water: {
        consumed: Math.round(summary.totalWaterMl / 1000 * 100) / 100,
        target: targets.waterTargetL,
        remaining: Math.max(0, Math.round((targets.waterTargetL - summary.totalWaterMl / 1000) * 100) / 100),
        percent: Math.min(100, Math.round((summary.totalWaterMl / 1000 / targets.waterTargetL) * 100)),
      },
    };
  }

  // Get macro breakdown for a meal
  getMacroBreakdown(log) {
    const proteinCal = log.totalProtein * 4;
    const carbCal = log.totalCarbs * 4;
    const fatCal = log.totalFat * 9;
    const totalCal = proteinCal + carbCal + fatCal;

    if (totalCal === 0) return { protein: 0, carbs: 0, fat: 0 };

    return {
      protein: Math.round((proteinCal / totalCal) * 100),
      carbs: Math.round((carbCal / totalCal) * 100),
      fat: Math.round((fatCal / totalCal) * 100),
    };
  }

  // Delete a meal log
  async deleteMeal(userId, logId) {
    return NutritionLog.findOneAndDelete({ _id: logId, userId });
  }

  // Update a meal log
  async updateMeal(userId, logId, updates) {
    const log = await NutritionLog.findOneAndUpdate(
      { _id: logId, userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    return log;
  }

  // Log water intake
  async logWater(userId, amountMl, date = new Date()) {
    // Create a minimal nutrition log for water
    const waterLog = new NutritionLog({
      userId,
      mealType: 'snack',
      mealName: 'Water',
      items: [],
      totalCalories: 0,
      totalProtein: 0,
      totalCarbs: 0,
      totalFat: 0,
      loggedAt: date,
      source: 'manual',
      waterMl: amountMl,
    });

    await waterLog.save();
    return waterLog;
  }

  // Get water intake for day
  async getDailyWaterIntake(userId, date = new Date()) {
    const summary = await this.getDailySummary(userId, date);
    return summary.totalWaterMl;
  }

  // Get nutrition insights
  async getNutritionInsights(userId, days = 7) {
    const weeklySummary = await this.getWeeklySummary(userId);
    const profile = await UserProfile.findOne({ userId });
    const targets = profile ? profileService.calculateMacroTargets(profile) : null;

    if (!targets || !weeklySummary.dailySummaries.length) return null;

    const daysWithData = weeklySummary.daysWithData;
    const avgCalories = weeklySummary.averages.calories;
    const avgProtein = weeklySummary.averages.protein;
    const avgCarbs = weeklySummary.averages.carbs;
    const avgFat = weeklySummary.averages.fat;
    const avgWater = weeklySummary.averages.waterL;

    const insights = [];

    // Calorie insights
    if (avgCalories > targets.dailyCalorieTarget * 1.1) {
      insights.push({
        type: 'warning',
        category: 'calories',
        message: `You're averaging ${avgCalories} kcal/day, which is ${Math.round(((avgCalories - targets.dailyCalorieTarget) / targets.dailyCalorieTarget) * 100)}% above your target of ${targets.dailyCalorieTarget} kcal.`,
        action: 'Consider reducing portion sizes or increasing activity.',
      });
    } else if (avgCalories < targets.dailyCalorieTarget * 0.9) {
      insights.push({
        type: 'info',
        category: 'calories',
        message: `You're averaging ${avgCalories} kcal/day, below your target of ${targets.dailyCalorieTarget} kcal.`,
        action: 'Ensure you\'re eating enough to support your goals.',
      });
    } else {
      insights.push({
        type: 'success',
        category: 'calories',
        message: `Great job! Your average of ${avgCalories} kcal/day is on target.`,
        action: 'Keep up the consistent nutrition.',
      });
    }

    // Protein insights
    if (avgProtein < targets.proteinTargetG * 0.8) {
      insights.push({
        type: 'warning',
        category: 'protein',
        message: `Average protein intake is ${avgProtein}g/day, below your target of ${targets.proteinTargetG}g.`,
        action: 'Add a protein source to each meal or consider a supplement.',
      });
    } else if (avgProtein >= targets.proteinTargetG) {
      insights.push({
        type: 'success',
        category: 'protein',
        message: `Excellent! You're hitting your protein target of ${targets.proteinTargetG}g/day.`,
        action: 'Maintain this intake for muscle support.',
      });
    }

    // Water insights
    if (avgWater < targets.waterTargetL * 0.8) {
      insights.push({
        type: 'warning',
        category: 'hydration',
        message: `Average water intake is ${avgWater}L/day, below your target of ${targets.waterTargetL}L.`,
        action: 'Set reminders to drink water throughout the day.',
      });
    }

    // Consistency insight
    if (daysWithData < days * 0.7) {
      insights.push({
        type: 'info',
        category: 'consistency',
        message: `You logged meals on ${daysWithData} of the last ${days} days.`,
        action: 'Try to log every meal for better tracking accuracy.',
      });
    }

    return {
      period: { days, daysWithData },
      averages: { calories: avgCalories, protein: avgProtein, carbs: avgCarbs, fat: avgFat, water: avgWater },
      targets,
      insights,
    };
  }

  // Search food database (placeholder - would integrate with real API)
  async searchFood(query) {
    // This would integrate with a food database API like USDA, Nutritionix, etc.
    // For now, return mock data structure
    return {
      query,
      results: [],
      message: 'Food database integration needed',
    };
  }

  // Get meal suggestions based on remaining macros
  async getMealSuggestions(userId, mealType) {
    const summary = await this.getDailySummary(userId);
    const profile = await UserProfile.findOne({ userId });
    const targets = profile ? profileService.calculateMacroTargets(profile) : null;

    if (!targets) return [];

    const remaining = {
      calories: Math.max(0, targets.dailyCalorieTarget - summary.totalCalories),
      protein: Math.max(0, targets.proteinTargetG - summary.totalProtein),
      carbs: Math.max(0, targets.carbTargetG - summary.totalCarbs),
      fat: Math.max(0, targets.fatTargetG - summary.totalFat),
    };

    // Find recipes that fit remaining macros
    const recipes = await Recipe.find({
      isPublic: true,
      calories: { $lte: remaining.calories + 100 },
      protein: { $gte: remaining.protein * 0.5 },
    }).limit(5).lean();

    return recipes.map(recipe => ({
      ...recipe,
      fitsRemaining: {
        calories: recipe.calories <= remaining.calories,
        protein: recipe.protein >= remaining.protein * 0.3,
      },
    }));
  }
}

export const nutritionService = new NutritionService();
export default nutritionService;