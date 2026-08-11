// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\NutritionLog.js
import mongoose from 'mongoose';

const foodItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 0 },
  unit: { type: String, default: 'g' }, // g, ml, oz, cup, tbsp, tsp, piece, serving
  calories: { type: Number, required: true, min: 0 },
  protein: { type: Number, required: true, min: 0 }, // grams
  carbs: { type: Number, required: true, min: 0 }, // grams
  fat: { type: Number, required: true, min: 0 }, // grams
  fiber: { type: Number, default: 0, min: 0 }, // grams
  sugar: { type: Number, default: 0, min: 0 }, // grams
  sodium: { type: Number, default: 0, min: 0 }, // mg
  // Source info
  source: {
    type: String,
    enum: ['manual', 'barcode', 'database', 'recipe', 'ai_scan'],
    default: 'manual',
  },
  barcode: String,
  foodDatabaseId: String,
  // Serving info
  servingSize: Number,
  servingUnit: String,
}, { _id: false });

const nutritionLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // Meal info
  mealType: {
    type: String,
    enum: ['breakfast', 'lunch', 'dinner', 'snack', 'pre_workout', 'post_workout', 'other'],
    required: true,
  },
  mealName: String, // e.g., "Chicken Rice Bowl"
  // Food items
  items: [foodItemSchema],
  // Totals (calculated)
  totalCalories: { type: Number, default: 0, min: 0 },
  totalProtein: { type: Number, default: 0, min: 0 },
  totalCarbs: { type: Number, default: 0, min: 0 },
  totalFat: { type: Number, default: 0, min: 0 },
  totalFiber: { type: Number, default: 0, min: 0 },
  totalSugar: { type: Number, default: 0, min: 0 },
  totalSodium: { type: Number, default: 0, min: 0 },
  // Timing
  loggedAt: { type: Date, required: true, default: Date.now },
  // Source
  source: {
    type: String,
    enum: ['manual', 'barcode', 'recipe', 'meal_plan', 'ai_generated'],
    default: 'manual',
  },
  // Recipe reference
  recipeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' },
  // Notes
  notes: String,
  // Water intake logged with this meal (ml)
  waterMl: { type: Number, default: 0, min: 0 },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
nutritionLogSchema.index({ userId: 1, loggedAt: -1 });
nutritionLogSchema.index({ userId: 1, mealType: 1, loggedAt: -1 });

// Virtual for user
nutritionLogSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Pre-save to calculate totals
nutritionLogSchema.pre('save', function(next) {
  if (this.items && this.items.length > 0) {
    this.totalCalories = this.items.reduce((sum, item) => sum + (item.calories || 0), 0);
    this.totalProtein = this.items.reduce((sum, item) => sum + (item.protein || 0), 0);
    this.totalCarbs = this.items.reduce((sum, item) => sum + (item.carbs || 0), 0);
    this.totalFat = this.items.reduce((sum, item) => sum + (item.fat || 0), 0);
    this.totalFiber = this.items.reduce((sum, item) => sum + (item.fiber || 0), 0);
    this.totalSugar = this.items.reduce((sum, item) => sum + (item.sugar || 0), 0);
    this.totalSodium = this.items.reduce((sum, item) => sum + (item.sodium || 0), 0);
  }
  next();
});

// Method to get macro breakdown percentages
nutritionLogSchema.methods.getMacroPercentages = function() {
  const proteinCal = this.totalProtein * 4;
  const carbCal = this.totalCarbs * 4;
  const fatCal = this.totalFat * 9;
  const totalCal = proteinCal + carbCal + fatCal;

  if (totalCal === 0) return { protein: 0, carbs: 0, fat: 0 };

  return {
    protein: Math.round((proteinCal / totalCal) * 100),
    carbs: Math.round((carbCal / totalCal) * 100),
    fat: Math.round((fatCal / totalCal) * 100),
  };
};

// Static method to get daily summary
nutritionLogSchema.statics.getDailySummary = async function(userId, date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const logs = await this.find({
    userId,
    loggedAt: { $gte: startOfDay, $lte: endOfDay },
  }).lean();

  const summary = {
    date,
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    totalFiber: 0,
    totalSugar: 0,
    totalSodium: 0,
    totalWaterMl: 0,
    byMealType: {
      breakfast: { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 },
      lunch: { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 },
      dinner: { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 },
      snack: { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 },
      pre_workout: { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 },
      post_workout: { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 },
      other: { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 },
    },
    mealCount: 0,
  };

  logs.forEach(log => {
    summary.totalCalories += log.totalCalories;
    summary.totalProtein += log.totalProtein;
    summary.totalCarbs += log.totalCarbs;
    summary.totalFat += log.totalFat;
    summary.totalFiber += log.totalFiber;
    summary.totalSugar += log.totalSugar;
    summary.totalSodium += log.totalSodium;
    summary.totalWaterMl += log.waterMl || 0;
    summary.mealCount += 1;

    const mealKey = log.mealType || 'other';
    if (summary.byMealType[mealKey]) {
      summary.byMealType[mealKey].calories += log.totalCalories;
      summary.byMealType[mealKey].protein += log.totalProtein;
      summary.byMealType[mealKey].carbs += log.totalCarbs;
      summary.byMealType[mealKey].fat += log.totalFat;
      summary.byMealType[mealKey].count += 1;
    }
  });

  // Include meal logs for frontend consumption
  summary.mealLogs = logs;
  summary.totalWaterMl = summary.totalWaterMl;

  return summary;
};

// Static method to get weekly summary
nutritionLogSchema.statics.getWeeklySummary = async function(userId, startDate) {
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6);
  endDate.setHours(23, 59, 59, 999);

  const dailySummaries = [];
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const daySummary = await this.getDailySummary(userId, new Date(d));
    dailySummaries.push(daySummary);
  }

  const weeklyTotals = dailySummaries.reduce((acc, day) => {
    acc.totalCalories += day.totalCalories;
    acc.totalProtein += day.totalProtein;
    acc.totalCarbs += day.totalCarbs;
    acc.totalFat += day.totalFat;
    acc.totalFiber += day.totalFiber;
    acc.totalSugar += day.totalSugar;
    acc.totalSodium += day.totalSodium;
    acc.totalWaterMl += day.totalWaterMl;
    acc.mealCount += day.mealCount;
    return acc;
  }, {
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    totalFiber: 0,
    totalSugar: 0,
    totalSodium: 0,
    totalWaterMl: 0,
    mealCount: 0,
  });

  const daysWithData = dailySummaries.filter(d => d.mealCount > 0).length;

  return {
    weekStart: startDate,
    weekEnd: endDate,
    daysWithData,
    dailySummaries,
    averages: {
      calories: daysWithData > 0 ? Math.round(weeklyTotals.totalCalories / daysWithData) : 0,
      protein: daysWithData > 0 ? Math.round(weeklyTotals.totalProtein / daysWithData) : 0,
      carbs: daysWithData > 0 ? Math.round(weeklyTotals.totalCarbs / daysWithData) : 0,
      fat: daysWithData > 0 ? Math.round(weeklyTotals.totalFat / daysWithData) : 0,
      waterL: daysWithData > 0 ? Math.round((weeklyTotals.totalWaterMl / daysWithData) / 1000 * 10) / 10 : 0,
    },
    totals: weeklyTotals,
  };
};

export const NutritionLog = mongoose.model('NutritionLog', nutritionLogSchema);
export default NutritionLog;