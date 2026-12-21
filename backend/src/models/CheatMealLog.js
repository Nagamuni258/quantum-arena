// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\CheatMealLog.js
import mongoose from 'mongoose';

const cheatMealLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // Meal details
  description: { type: String, required: true },
  estimatedCalories: { type: Number, required: true, min: 0 },
  estimatedProtein: { type: Number, default: 0, min: 0 },
  estimatedCarbs: { type: Number, default: 0, min: 0 },
  estimatedFat: { type: Number, default: 0, min: 0 },
  // Timing
  loggedAt: { type: Date, required: true, default: Date.now },
  mealDate: { type: Date, required: true }, // The date the cheat meal was consumed
  // Approval workflow
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'self_approved'],
    default: 'self_approved',
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date,
  accountabilityPartnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // Nutrition log created when meal is approved as eaten (for protein/calorie recalculation)
  linkedNutritionLogId: { type: mongoose.Schema.Types.ObjectId, ref: 'NutritionLog', default: null },
  // Self-reflection (for self-approval mode)
  selfReflection: {
    howDoYouFeel: String, // "How do you feel after this meal?"
    wasItWorthIt: Boolean,
    wouldDoAgain: Boolean,
    notes: String,
  },
  // Recovery calculations (auto-generated)
  recoverySuggestions: {
    recommendedCardioMinutes: Number,
    recommendedCardioType: String, // "HIIT", "Steady State", "Walking"
    recommendedHydrationMl: Number,
    recommendedProteinAdjustmentG: Number, // Extra protein next day
    recommendedCalorieAdjustmentNextDay: Number, // Calorie deficit next day
    explanation: String,
  },
  // Impact calculations
  calorieSurplus: Number, // vs daily goal
  weeklyBudgetUsed: Number, // calories used from weekly cheat budget
  weeklyBudgetRemaining: Number,
  // Metadata
  source: {
    type: String,
    enum: ['manual', 'photo_ai', 'barcode', 'restaurant'],
    default: 'manual',
  },
  photoUrl: String,
  tags: [String], // e.g., ["pizza", "weekend", "social"]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
cheatMealLogSchema.index({ userId: 1, loggedAt: -1 });
cheatMealLogSchema.index({ userId: 1, mealDate: -1 });
cheatMealLogSchema.index({ userId: 1, approvalStatus: 1 });

// Virtual for user
cheatMealLogSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for accountability partner
cheatMealLogSchema.virtual('accountabilityPartner', {
  ref: 'User',
  localField: 'accountabilityPartnerId',
  foreignField: '_id',
  justOne: true,
});

// Static method to calculate recovery suggestions
cheatMealLogSchema.statics.calculateRecovery = function(cheatMeal, userProfile) {
  const { estimatedCalories, estimatedProtein, estimatedCarbs, estimatedFat } = cheatMeal;
  const dailyCalorieTarget = userProfile?.dailyCalorieTarget || 2400;
  const weightKg = userProfile?.weightKg || 70;

  // Calorie surplus vs daily goal
  const calorieSurplus = Math.max(0, estimatedCalories - (dailyCalorieTarget * 0.4)); // Assuming meal is ~40% of daily

  // Cardio to burn surplus (MET values: running 8 MET, cycling 7.5, walking 3.5)
  // kcal burned = MET * weight(kg) * time(hours)
  const runningMET = 8;
  const cyclingMET = 7.5;
  const walkingMET = 3.5;

  const runningHours = calorieSurplus / (runningMET * weightKg);
  const cyclingHours = calorieSurplus / (cyclingMET * weightKg);
  const walkingHours = calorieSurplus / (walkingMET * weightKg);

  const recommendedCardioMinutes = Math.round(Math.min(runningHours, cyclingHours, walkingHours) * 60);

  // Determine cardio type based on surplus
  let recommendedCardioType = 'Walking';
  if (calorieSurplus > 800) recommendedCardioType = 'HIIT';
  else if (calorieSurplus > 400) recommendedCardioType = 'Steady State Cardio';

  // Hydration: 500ml per 500kcal surplus
  const recommendedHydrationMl = Math.round((calorieSurplus / 500) * 500);

  // Protein adjustment: 0.8g per kg bodyweight extra
  const recommendedProteinAdjustmentG = Math.round(weightKg * 0.8);

  // Next day calorie adjustment: aim for 50% of surplus as deficit
  const recommendedCalorieAdjustmentNextDay = Math.round(calorieSurplus * 0.5);

  // Explanation
  const explanations = [
    `This cheat meal puts you ~${calorieSurplus} kcal over your meal target.`,
    `A ${recommendedCardioMinutes}-minute ${recommendedCardioType.toLowerCase()} session can help offset this.`,
    `Drink an extra ${recommendedHydrationMl}ml water to support digestion and metabolism.`,
    `Add ${recommendedProteinAdjustmentG}g protein tomorrow to support muscle recovery.`,
    `Consider a ${recommendedCalorieAdjustmentNextDay} kcal deficit tomorrow to balance your weekly average.`,
  ];

  return {
    recommendedCardioMinutes,
    recommendedCardioType,
    recommendedHydrationMl,
    recommendedProteinAdjustmentG,
    recommendedCalorieAdjustmentNextDay,
    explanation: explanations.join(' '),
    calorieSurplus,
  };
};

// Static method to get weekly cheat meal stats
cheatMealLogSchema.statics.getWeeklyStats = async function(userId, weekStart) {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  const meals = await this.find({
    userId,
    mealDate: { $gte: weekStart, $lte: weekEnd },
    approvalStatus: { $in: ['approved', 'self_approved'] },
  }).lean();

  const totalCalories = meals.reduce((sum, m) => sum + m.estimatedCalories, 0);
  const weeklyBudget = 1500; // From PRD
  const remainingBudget = Math.max(0, weeklyBudget - totalCalories);

  return {
    weekStart,
    weekEnd,
    mealCount: meals.length,
    totalCalories,
    weeklyBudget,
    remainingBudget,
    budgetUsedPercent: Math.round((totalCalories / weeklyBudget) * 100),
    meals: meals.map(m => ({
      id: m._id,
      description: m.description,
      calories: m.estimatedCalories,
      date: m.mealDate,
      burnTimeNeeded: `${Math.round(m.estimatedCalories / 14)} min Cardio`,
    })),
  };
};

export const CheatMealLog = mongoose.model('CheatMealLog', cheatMealLogSchema);
export default CheatMealLog;