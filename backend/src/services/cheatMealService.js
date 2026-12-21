// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\services\cheatMealService.js
import { CheatMealLog, UserProfile, UserAchievement, AccountabilityPartner, NutritionLog } from '../models/index.js';
import { profileService } from './profileService.js';

class CheatMealService {
  // Approve cheat meal as actually eaten ("I ate it")
  // Creates a linked NutritionLog entry so daily protein/calorie totals recalculate
  async approveCheatMealAsEaten(userId, mealId, reflection = null) {
    const cheatMeal = await CheatMealLog.findOne({ _id: mealId, userId });

    if (!cheatMeal) {
      throw new Error('Cheat meal not found');
    }
    if (cheatMeal.approvalStatus === 'rejected') {
      throw new Error('This cheat meal was marked as skipped');
    }
    if (cheatMeal.approvalStatus === 'approved' || cheatMeal.approvalStatus === 'self_approved') {
      throw new Error('Cheat meal already counted as eaten');
    }

    cheatMeal.approvalStatus = 'self_approved';
    cheatMeal.approvedAt = new Date();
    if (reflection) {
      cheatMeal.selfReflection = { ...cheatMeal.selfReflection, ...reflection };
    }

    // Create the nutrition log that recalculates today's totals
    const nutritionLog = await this.syncCheatMealToNutrition(userId, cheatMeal);

    await cheatMeal.save();

    // Recalculate weekly budget after counting it
    const weekStart = new Date(cheatMeal.mealDate);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const weeklyStats = await CheatMealLog.getWeeklyStats(userId, weekStart);
    cheatMeal.weeklyBudgetUsed = weeklyStats.totalCalories;
    cheatMeal.weeklyBudgetRemaining = weeklyStats.remainingBudget;
    await cheatMeal.save();

    // Return refreshed daily summary so client can show updated protein values
    const dailySummary = await NutritionLog.getDailySummary(userId, new Date());

    return {
      cheatMeal,
      nutritionImpact: {
        caloriesAdded: nutritionLog?.totalCalories || 0,
        proteinAdded: nutritionLog?.totalProtein || 0,
        carbsAdded: nutritionLog?.totalCarbs || 0,
        fatAdded: nutritionLog?.totalFat || 0,
        nutritionLogId: nutritionLog?._id || null,
      },
      dailySummary,
      weeklyStats,
    };
  }

  // Mark cheat meal as NOT eaten (skipped) - excluded from all totals
  async rejectCheatMeal(userId, mealId, notes = '') {
    const cheatMeal = await CheatMealLog.findOne({ _id: mealId, userId });

    if (!cheatMeal) {
      throw new Error('Cheat meal not found');
    }

    const wasCounted = cheatMeal.approvalStatus === 'approved' || cheatMeal.approvalStatus === 'self_approved';

    cheatMeal.approvalStatus = 'rejected';
    cheatMeal.approvedAt = null;
    if (notes) {
      cheatMeal.selfReflection = { ...cheatMeal.selfReflection, notes };
    }
    await cheatMeal.save();

    // If it was previously counted, remove its nutrition log so totals recalculate back down
    let removedNutritionLog = false;
    if (wasCounted && cheatMeal.linkedNutritionLogId) {
      const res = await NutritionLog.deleteOne({ _id: cheatMeal.linkedNutritionLogId, userId });
      removedNutritionLog = res.deletedCount > 0;
    }

    const weekStart = new Date(cheatMeal.mealDate);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const weeklyStats = await CheatMealLog.getWeeklyStats(userId, weekStart);

    return {
      cheatMeal,
      removedNutritionLog,
      weeklyStats,
    };
  }

  // Sync an approved cheat meal into a NutritionLog (upsert by linked id)
  async syncCheatMealToNutrition(userId, cheatMeal) {
    let log = cheatMeal.linkedNutritionLogId
      ? await NutritionLog.findOne({ _id: cheatMeal.linkedNutritionLogId, userId })
      : null;

    if (!log) {
      log = new NutritionLog({ userId });
    }

    log.mealType = 'other';
    log.mealName = `${cheatMeal.description} (Cheat Meal)`;
    log.items = [{
      name: cheatMeal.description,
      quantity: 1,
      unit: 'serving',
      calories: cheatMeal.estimatedCalories || 0,
      protein: cheatMeal.estimatedProtein || 0,
      carbs: cheatMeal.estimatedCarbs || 0,
      fat: cheatMeal.estimatedFat || 0,
      source: 'manual',
    }];
    log.loggedAt = cheatMeal.mealDate || new Date();
    log.source = 'manual';
    log.notes = 'Auto-created from approved cheat meal';

    await log.save();

    cheatMeal.linkedNutritionLogId = log._id;
    return log;
  }

  // Log a cheat meal
  async logCheatMeal(userId, cheatMealData) {
    const profile = await UserProfile.findOne({ userId });
    const recovery = CheatMealLog.calculateRecovery(cheatMealData, profile);

    // Every logged meal starts pending - user must confirm "I ate it" or "skipped"
    let approvalStatus = 'pending';
    let accountabilityPartnerId = null;

    const partner = await AccountabilityPartner.findOne({
      userId,
      status: 'active',
      'permissions.approveCheatMeals': true,
    });

    if (partner) {
      accountabilityPartnerId = partner.partnerUserId;
    }

    const cheatMeal = new CheatMealLog({
      userId,
      description: cheatMealData.description,
      estimatedCalories: cheatMealData.estimatedCalories,
      estimatedProtein: cheatMealData.estimatedProtein || 0,
      estimatedCarbs: cheatMealData.estimatedCarbs || 0,
      estimatedFat: cheatMealData.estimatedFat || 0,
      loggedAt: new Date(),
      mealDate: cheatMealData.mealDate || new Date(),
      approvalStatus,
      accountabilityPartnerId,
      selfReflection: cheatMealData.selfReflection,
      recoverySuggestions: recovery,
      calorieSurplus: recovery.calorieSurplus,
      source: cheatMealData.source || 'manual',
      photoUrl: cheatMealData.photoUrl,
      tags: cheatMealData.tags || [],
    });

    await cheatMeal.save();

    // Get weekly stats after logging
    const weekStart = new Date(cheatMeal.mealDate);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const weeklyStats = await CheatMealLog.getWeeklyStats(userId, weekStart);
    cheatMeal.weeklyBudgetUsed = weeklyStats.totalCalories;
    cheatMeal.weeklyBudgetRemaining = weeklyStats.remainingBudget;
    await cheatMeal.save();

    return {
      cheatMeal,
      recovery,
      weeklyStats,
      requiresApproval: approvalStatus === 'pending',
    };
  }

  // Get cheat meal history
  async getCheatMealHistory(userId, options = {}) {
    const { limit = 20, skip = 0, startDate, endDate, approvalStatus } = options;

    const query = { userId };
    if (approvalStatus) query.approvalStatus = approvalStatus;
    if (startDate || endDate) {
      query.mealDate = {};
      if (startDate) query.mealDate.$gte = new Date(startDate);
      if (endDate) query.mealDate.$lte = new Date(endDate);
    }

    const meals = await CheatMealLog.find(query)
      .sort({ mealDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await CheatMealLog.countDocuments(query);

    return { meals, total, hasMore: skip + meals.length < total };
  }

  // Get cheat meal analysis / insights
  async getCheatMealAnalysis(userId, weeks = 4) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (weeks * 7));

    const meals = await CheatMealLog.find({
      userId,
      mealDate: { $gte: startDate, $lte: endDate },
    }).sort({ mealDate: -1 }).lean();

    if (meals.length === 0) {
      return { message: 'No cheat meals logged in this period', weeks };
    }

    const weeklyBudget = 1500;
    const totalCalories = meals.reduce((sum, m) => sum + m.estimatedCalories, 0);

    // Group by week
    const weeklyBreakdown = {};
    meals.forEach(meal => {
      const weekStart = new Date(meal.mealDate);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      weekStart.setHours(0, 0, 0, 0);
      const key = weekStart.toISOString().split('T')[0];

      if (!weeklyBreakdown[key]) {
        weeklyBreakdown[key] = { count: 0, calories: 0 };
      }
      weeklyBreakdown[key].count++;
      weeklyBreakdown[key].calories += meal.estimatedCalories;
    });

    const overBudgetWeeks = Object.values(weeklyBreakdown).filter(
      (w) => w.calories > weeklyBudget
    ).length;

    return {
      period: { weeks, startDate, endDate },
      totalMeals: meals.length,
      totalCalories,
      avgCaloriesPerMeal: Math.round(totalCalories / meals.length),
      weeklyBudget,
      overBudgetWeeks,
      weeklyBreakdown: Object.entries(weeklyBreakdown).map(
        ([week, data]) => ({
          week,
          count: data.count,
          calories: data.calories,
          overBudget: data.calories > weeklyBudget,
        })
      ),
      commonTags: this.getMostCommonTags(meals),
    };
  }

  // Get recovery plan based on recent cheat meals
  async getRecoveryPlan(userId) {
    const recovery = await this.getCheatMealInsights(userId, 1);
    if (!recovery || !recovery.period) {
      return { message: 'No recent cheat meals to recover from' };
    }

    const profile = await UserProfile.findOne({ userId });
    const weightKg = profile?.weightKg || 70;

    const recommendations = [];
    if (recovery.totalCalories > 0) {
      const surplus = recovery.totalCalories;
      const cardioMinutes = Math.round(surplus / (8 * weightKg / 60));
      recommendations.push({
        type: 'cardio',
        name: 'Recovery Burn Session',
        duration: Math.min(cardioMinutes, 45),
        description: `${Math.round(surplus)} kcal surplus to offset`,
      });
    }

    return {
      ...recovery,
      recoveryRecommendations: recommendations,
      profile: {
        weightKg: profile?.weightKg,
        dailyCalorieTarget: profile?.dailyCalorieTarget,
      },
    };
  }

  // Check if a cheat meal is allowed today based on weekly budget
  async isCheatMealAllowed(userId) {
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const stats = await this.getWeeklyStats(userId, weekStart);
    const weeklyBudget = 1500;

    const weeklyCalories = stats.totalCalories || 0;

    return {
      allowed: weeklyCalories < weeklyBudget,
      weeklyCaloriesUsed: weeklyCalories,
      weeklyBudget,
      remainingBudget: Math.max(0, weeklyBudget - weeklyCalories),
      mealsThisWeek: stats.mealCount || 0,
    };
  }

  // Get weekly cheat meal stats
  async getWeeklyStats(userId, weekStart = null) {
    const start = weekStart || new Date();
    start.setDate(start.getDate() - start.getDay());
    start.setHours(0, 0, 0, 0);

    return CheatMealLog.getWeeklyStats(userId, start);
  }

  // Approve/reject cheat meal (by accountability partner)
  async reviewCheatMeal(userId, cheatMealId, partnerId, approved, notes = '') {
    const cheatMeal = await CheatMealLog.findOne({
      _id: cheatMealId,
      accountabilityPartnerId: partnerId,
      approvalStatus: 'pending',
    });

    if (!cheatMeal) {
      throw new Error('Cheat meal not found or not pending your approval');
    }

    cheatMeal.approvalStatus = approved ? 'approved' : 'rejected';
    cheatMeal.approvedBy = partnerId;
    cheatMeal.approvedAt = new Date();

    if (!approved) {
      cheatMeal.selfReflection = {
        ...cheatMeal.selfReflection,
        partnerNotes: notes,
      };
    }

    await cheatMeal.save();

    // Update partner stats
    await AccountabilityPartner.findOneAndUpdate(
      { userId: cheatMeal.userId, partnerUserId: partnerId },
      { $inc: { cheatMealsApproved: approved ? 1 : 0, cheatMealsRejected: approved ? 0 : 1 } }
    );

    // If approved, update weekly budget
    if (approved) {
      const weekStart = new Date(cheatMeal.mealDate);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      weekStart.setHours(0, 0, 0, 0);

      const weeklyStats = await CheatMealLog.getWeeklyStats(userId, weekStart);
      cheatMeal.weeklyBudgetUsed = weeklyStats.totalCalories;
      cheatMeal.weeklyBudgetRemaining = weeklyStats.remainingBudget;
      await cheatMeal.save();
    }

    return cheatMeal;
  }

  // Submit self-reflection (for self-approval mode)
  async submitSelfReflection(userId, cheatMealId, reflection) {
    const cheatMeal = await CheatMealLog.findOne({
      _id: cheatMealId,
      userId,
      approvalStatus: 'self_approved',
    });

    if (!cheatMeal) {
      throw new Error('Cheat meal not found');
    }

    cheatMeal.selfReflection = reflection;
    await cheatMeal.save();

    return cheatMeal;
  }

  // Delete cheat meal
  async deleteCheatMeal(userId, cheatMealId) {
    const cheatMeal = await CheatMealLog.findOneAndDelete({ _id: cheatMealId, userId });

    if (cheatMeal) {
      // Update weekly stats
      const weekStart = new Date(cheatMeal.mealDate);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      weekStart.setHours(0, 0, 0, 0);

      // Recalculate weekly stats
      await CheatMealLog.getWeeklyStats(userId, weekStart);
    }

    return cheatMeal;
  }

  // Get recovery suggestions for a cheat meal
  async getRecoverySuggestions(userId, cheatMealId) {
    const cheatMeal = await CheatMealLog.findOne({ _id: cheatMealId, userId });
    if (!cheatMeal) throw new Error('Cheat meal not found');

    const profile = await UserProfile.findOne({ userId });
    const recovery = CheatMealLog.calculateRecovery(cheatMeal, profile);

    return {
      cheatMeal,
      recovery,
      // Generate specific workout recommendations
      workoutRecommendations: this.generateWorkoutRecommendations(recovery, profile),
    };
  }

  // Generate specific workout recommendations
  generateWorkoutRecommendations(recovery, profile) {
    const { recommendedCardioMinutes, recommendedCardioType, calorieSurplus } = recovery;
    const fitnessLevel = profile?.fitnessLevel || 'beginner';

    const recommendations = [];

    if (recommendedCardioType === 'HIIT') {
      recommendations.push({
        type: 'HIIT',
        name: '20-min HIIT Burn',
        duration: Math.min(recommendedCardioMinutes, 20),
        description: 'High-intensity intervals to maximize calorie burn in minimal time',
        exercises: [
          { name: 'Burpees', duration: '40s', rest: '20s' },
          { name: 'Mountain Climbers', duration: '40s', rest: '20s' },
          { name: 'Jump Squats', duration: '40s', rest: '20s' },
          { name: 'High Knees', duration: '40s', rest: '20s' },
        ],
        rounds: 3,
      });
    } else if (recommendedCardioType === 'Steady State Cardio') {
      recommendations.push({
        type: 'Steady State',
        name: `${recommendedCardioMinutes}-min Steady Cardio`,
        duration: recommendedCardioMinutes,
        description: 'Moderate intensity sustained cardio for fat oxidation',
        options: ['Jogging', 'Cycling', 'Rowing', 'Incline Walking', 'Swimming'],
      });
    } else {
      recommendations.push({
        type: 'Walking',
        name: `${recommendedCardioMinutes}-min Brisk Walk`,
        duration: recommendedCardioMinutes,
        description: 'Low-impact activity to increase NEAT and aid digestion',
        intensity: 'Moderate (able to talk but not sing)',
      });
    }

    // Add strength recommendation for next day
    recommendations.push({
      type: 'Strength',
      name: 'Next Day: Full Body Strength',
      description: 'Prioritize compound movements to utilize extra glycogen',
      focus: 'Heavy compounds (squats, deadlifts, presses) at 75-80% 1RM',
      timing: 'Next training day',
    });

    return recommendations;
  }

  // Get cheat meal insights
  async getCheatMealInsights(userId, weeks = 4) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (weeks * 7));

    const meals = await CheatMealLog.find({
      userId,
      mealDate: { $gte: startDate, $lte: endDate },
      approvalStatus: { $in: ['approved', 'self_approved'] },
    }).sort({ mealDate: 1 }).lean();

    if (meals.length === 0) {
      return { message: 'No cheat meals logged in this period' };
    }

    const totalCalories = meals.reduce((sum, m) => sum + m.estimatedCalories, 0);
    const avgCalories = Math.round(totalCalories / meals.length);
    const weeklyBudget = 1500;

    // Group by week
    const weeklyData = {};
    meals.forEach(meal => {
      const weekStart = new Date(meal.mealDate);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      weekStart.setHours(0, 0, 0, 0);
      const key = weekStart.toISOString().split('T')[0];

      if (!weeklyData[key]) {
        weeklyData[key] = { calories: 0, count: 0, meals: [] };
      }
      weeklyData[key].calories += meal.estimatedCalories;
      weeklyData[key].count++;
      weeklyData[key].meals.push(meal);
    });

    const overBudgetWeeks = Object.values(weeklyData).filter(w => w.calories > weeklyBudget).length;

    const insights = [];

    if (meals.length > weeks * 2) {
      insights.push({
        type: 'warning',
        message: `You're averaging ${Math.round(meals.length / weeks)} cheat meals per week.`,
        action: 'Consider reducing frequency or planning cheat meals strategically.',
      });
    }

    if (overBudgetWeeks > 0) {
      insights.push({
        type: 'warning',
        message: `${overBudgetWeeks} of the last ${weeks} weeks exceeded the ${weeklyBudget} kcal weekly budget.`,
        action: 'Plan cheat meals earlier in the week to allow for recovery.',
      });
    }

    const mostCommonTags = this.getMostCommonTags(meals);
    if (mostCommonTags.length > 0) {
      insights.push({
        type: 'info',
        message: `Your most common cheat meals: ${mostCommonTags.slice(0, 3).join(', ')}.`,
        action: 'Consider healthier versions of these favorites.',
      });
    }

    return {
      period: { weeks, startDate, endDate },
      totalMeals: meals.length,
      totalCalories,
      avgCaloriesPerMeal: avgCalories,
      weeklyBudget,
      overBudgetWeeks,
      weeklyBreakdown: Object.entries(weeklyData).map(([week, data]) => ({
        week,
        calories: data.calories,
        count: data.count,
        overBudget: data.calories > weeklyBudget,
      })),
      commonTags: mostCommonTags,
      insights,
    };
  }

  getMostCommonTags(meals) {
    const tagCounts = {};
    meals.forEach(meal => {
      meal.tags?.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });
    return Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag);
  }
}

export const cheatMealService = new CheatMealService();
export default cheatMealService;