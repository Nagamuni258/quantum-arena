// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\GoalSettings.js
import mongoose from 'mongoose';

const goalSettingsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  goalType: {
    type: String,
    enum: ['weight_loss', 'muscle_gain', 'endurance', 'maintenance', 'recomposition'],
    required: true,
  },
  targetWeightKg: {
    type: Number,
    required: true,
    min: 30,
    max: 200,
  },
  targetDate: {
    type: Date,
    required: true,
  },
  startingWeightKg: {
    type: Number,
    required: true,
  },
  startingBodyFatPercentage: Number,
  // Weekly targets
  weeklyWeightChangeTargetKg: {
    type: Number,
    default: 0.5, // kg per week
  },
  weeklyWorkoutTarget: {
    type: Number,
    default: 3,
    min: 1,
    max: 14,
  },
  // Calculated fields
  totalWeightChangeKg: Number, // target - starting
  weeksToGoal: Number,
  dailyCalorieAdjustment: Number, // calculated deficit/surplus
  isActive: {
    type: Boolean,
    default: true,
  },
  completedAt: Date,
  // Progress tracking
  currentWeightKg: Number,
  currentBodyFatPercentage: Number,
  lastProgressUpdate: Date,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
goalSettingsSchema.index({ userId: 1, isActive: 1 });
goalSettingsSchema.index({ userId: 1, createdAt: -1 });

// Virtual for user
goalSettingsSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Pre-save to calculate derived fields
goalSettingsSchema.pre('save', function(next) {
  if (this.isModified('targetWeightKg') || this.isModified('startingWeightKg')) {
    this.totalWeightChangeKg = this.targetWeightKg - this.startingWeightKg;
  }

  if (this.isModified('targetDate') || this.isModified('createdAt')) {
    const start = this.createdAt || new Date();
    const diffTime = this.targetDate - start;
    this.weeksToGoal = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 7));
  }

  if (this.isModified('weeklyWeightChangeTargetKg') && this.weeksToGoal) {
    this.dailyCalorieAdjustment = this.weeklyWeightChangeTargetKg * 7700 / 7; // 7700 kcal per kg fat
  }

  next();
});

// Method to calculate progress percentage
goalSettingsSchema.methods.getProgressPercentage = function() {
  if (!this.currentWeightKg || !this.startingWeightKg) return 0;

  const totalChange = Math.abs(this.totalWeightChangeKg);
  const currentChange = Math.abs(this.currentWeightKg - this.startingWeightKg);

  if (totalChange === 0) return 100;
  return Math.min(100, Math.round((currentChange / totalChange) * 100));
};

// Method to get recommended weekly weight change based on goal
goalSettingsSchema.statics.getRecommendedWeeklyChange = function(goalType) {
  const recommendations = {
    weight_loss: 0.5, // kg/week
    muscle_gain: 0.25,
    recomposition: 0.25,
    endurance: 0,
    maintenance: 0,
  };
  return recommendations[goalType] || 0.5;
};

// Static method to create default goals for a user
goalSettingsSchema.statics.createDefault = async function(userId, profile) {
  const startDate = new Date();
  const targetDate = new Date(startDate);
  targetDate.setDate(targetDate.getDate() + 84); // 12 weeks default

  const defaults = {
    userId,
    goalType: profile?.goalType || 'recomposition',
    startDate,
    targetDate,
    currentWeightKg: profile?.weightKg || 70,
    startingWeightKg: profile?.weightKg || 70,
    targetWeightKg: profile?.targetWeightKg || (profile?.weightKg || 70) - 5,
    heightCm: profile?.heightCm || 175,
    age: profile?.age || 30,
    gender: profile?.gender || 'male',
    activityLevel: profile?.activityLevel || 'moderately_active',
    targetCalories: profile?.dailyCalorieTarget || 2500,
    targetProteinG: profile?.proteinTargetG || 125,
    targetCarbsG: profile?.carbTargetG || 300,
    targetFatG: profile?.fatTargetG || 70,
    targetWorkoutsPerWeek: 4,
    targetStepsPerDay: 10000,
    targetWaterIntakeL: 3.0,
    notificationsEnabled: true,
    weeklyCheckins: true,
    autoAdjustMacros: true,
  };

  const goals = new this(defaults);
  await goals.save();
  return goals;
};

export const GoalSettings = mongoose.model('GoalSettings', goalSettingsSchema);
export default GoalSettings;