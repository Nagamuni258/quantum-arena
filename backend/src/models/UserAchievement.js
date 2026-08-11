// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\UserAchievement.js
import mongoose from 'mongoose';

const achievementThresholds = {
  // Step achievements
  steps_5k_daily: { type: 'steps', threshold: 5000, period: 'daily', reward: '5% off protein' },
  steps_10k_3x_week: { type: 'steps', threshold: 10000, period: 'weekly', count: 3, weeks: 2, reward: '10% off + free shaker' },
  steps_50k_monthly: { type: 'steps', threshold: 50000, period: 'monthly', reward: 'Free shaker bottle' },
  steps_100k_cumulative: { type: 'steps', threshold: 100000, period: 'cumulative', reward: 'BCAA discount' },

  // Workout achievements
  workouts_20_monthly: { type: 'workouts', threshold: 20, period: 'monthly', reward: 'BOGO 50% off protein' },
  workouts_50_cumulative: { type: 'workouts', threshold: 50, period: 'cumulative', reward: '20% off creatine' },
  workouts_streak_7: { type: 'workout_streak', threshold: 7, period: 'consecutive_days', reward: '10% off pre-workout' },
  workouts_streak_30: { type: 'workout_streak', threshold: 30, period: 'consecutive_days', reward: 'Premium supplement stack' },

  // Strength PR achievements
  pr_squat: { type: 'strength_pr', exercise: 'squat', reward: '20% off creatine monohydrate' },
  pr_bench: { type: 'strength_pr', exercise: 'bench_press', reward: '20% off creatine monohydrate' },
  pr_deadlift: { type: 'strength_pr', exercise: 'deadlift', reward: '20% off creatine monohydrate' },
  pr_overhead_press: { type: 'strength_pr', exercise: 'overhead_press', reward: '15% off pre-workout' },

  // Endurance achievements
  running_100km_cumulative: { type: 'distance', activity: 'running', threshold: 100, unit: 'km', period: 'cumulative', reward: 'BCAA supplement discount' },
  running_5k_under_30: { type: 'pace', activity: 'running', distance: 5, threshold: 30, unit: 'minutes', reward: '10% off electrolytes' },
  cycling_200km_cumulative: { type: 'distance', activity: 'cycling', threshold: 200, unit: 'km', period: 'cumulative', reward: '15% off beta-alanine' },

  // Challenge achievements
  monthly_challenge_winner: { type: 'challenge', threshold: 1, period: 'monthly', reward: 'Premium supplement stack offer' },
  monthly_challenge_participant: { type: 'challenge', threshold: 1, period: 'monthly', reward: '5% off any supplement' },

  // Nutrition achievements
  protein_goal_7_days: { type: 'protein_streak', threshold: 7, period: 'consecutive_days', reward: '10% off protein' },
  hydration_goal_14_days: { type: 'hydration_streak', threshold: 14, period: 'consecutive_days', reward: 'Free water bottle' },
  meal_log_streak_30: { type: 'meal_log_streak', threshold: 30, period: 'consecutive_days', reward: '15% off meal plan' },

  // Weight/body composition
  weight_loss_5kg: { type: 'weight_loss', threshold: 5, unit: 'kg', reward: '20% off fat burner' },
  muscle_gain_3kg: { type: 'muscle_gain', threshold: 3, unit: 'kg', reward: '20% off mass gainer' },
};

const userAchievementSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  achievementKey: {
    type: String,
    required: true,
    enum: Object.keys(achievementThresholds),
  },
  achievementType: {
    type: String,
    enum: [
      'steps', 'workouts', 'workout_streak', 'strength_pr', 'distance',
      'pace', 'challenge', 'protein_streak', 'hydration_streak',
      'meal_log_streak', 'weight_loss', 'muscle_gain'
    ],
    required: true,
  },
  // Progress tracking
  currentProgress: { type: Number, default: 0 },
  thresholdValue: { type: Number, required: true },
  // For streak-based achievements
  streakCount: { type: Number, default: 0 },
  lastStreakDate: Date,
  // For PR achievements
  exerciseName: String,
  previousBest: Number,
  newBest: Number,
   // Status
   isUnlocked: { type: Boolean, default: false },
   unlockedAt: Date,
   rewardClaimed: { type: Boolean, default: false },
   claimedAt: Date,
   rewardPoints: { type: Number, default: 0 },
   rewardType: { type: String, enum: ['points','discount','offer','product'], default: 'points' },
   rewardDetails: mongoose.Schema.Types.Mixed,
   // Offer reference
   offerId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplementOffer' },
   // Metadata
   metadata: mongoose.Schema.Types.Mixed,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Compound index for efficient queries
userAchievementSchema.index({ userId: 1, achievementKey: 1 }, { unique: true });
userAchievementSchema.index({ userId: 1, isUnlocked: 1 });
userAchievementSchema.index({ userId: 1, achievementType: 1 });

// Virtual for user
userAchievementSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for supplement offer
userAchievementSchema.virtual('supplementOffer', {
  ref: 'SupplementOffer',
  localField: 'offerId',
  foreignField: '_id',
  justOne: true,
});

// Method to get progress percentage
userAchievementSchema.methods.getProgressPercent = function() {
  if (this.thresholdValue === 0) return 100;
  return Math.min(100, Math.round((this.currentProgress / this.thresholdValue) * 100));
};

// Method to check if unlocked
userAchievementSchema.methods.checkUnlock = function() {
  if (this.isUnlocked) return true;

  const unlocked = this.currentProgress >= this.thresholdValue;
  if (unlocked) {
    this.isUnlocked = true;
    this.unlockedAt = new Date();
  }
  return unlocked;
};

// Static method to get achievement config
userAchievementSchema.statics.getAchievementConfig = function(key) {
  return achievementThresholds[key];
};

// Static method to get all achievement configs
userAchievementSchema.statics.getAllAchievementConfigs = function() {
  return achievementThresholds;
};

// Static method to initialize user achievements
userAchievementSchema.statics.initializeForUser = async function(userId) {
  const configs = this.getAllAchievementConfigs();
  const operations = Object.entries(configs).map(([key, config]) => ({
    updateOne: {
      filter: { userId, achievementKey: key },
      update: {
        $setOnInsert: {
          userId,
          achievementKey: key,
          achievementType: config.type,
          thresholdValue: config.threshold,
          currentProgress: 0,
          isUnlocked: false,
          metadata: config,
        },
      },
      upsert: true,
    },
  }));

  return this.bulkWrite(operations);
};

// Static method to update step achievements
userAchievementSchema.statics.updateStepProgress = async function(userId, steps, date = new Date()) {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  // Daily 5k steps
  await this.findOneAndUpdate(
    { userId, achievementKey: 'steps_5k_daily' },
    { $max: { currentProgress: steps } },
    { upsert: true }
  );

  // Weekly 10k steps 3x/week for 2 weeks - this needs more complex logic
  // For now, track weekly 10k days
  const weekStart = new Date(dayStart);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Sunday
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);

  const weekly10kCount = await this.countDocuments({
    userId,
    achievementKey: 'steps_10k_3x_week',
    'metadata.weekStart': weekStart,
    currentProgress: { $gte: 10000 },
  });

  // Monthly 50k steps
  const monthStart = new Date(date);
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  // This is a simplified version - in production, you'd aggregate from ActivityLog
  return { updated: true };
};

// Static method to get user achievement stats
userAchievementSchema.statics.getStats = async function(userId) {
  const [totalAchievements, unlockedAchievements, claimedRewards] = await Promise.all([
    this.countDocuments({ userId }),
    this.countDocuments({ userId, isUnlocked: true }),
    this.countDocuments({ userId, rewardClaimed: true }),
  ]);

  const totalPoints = await this.aggregate([
    { $match: { userId } },
    { $group: { _id: null, totalPoints: { $sum: '$rewardPoints' } } },
  ]);

  const totalRewardPointsEarned = totalPoints[0]?.totalPoints || 0;

  return {
    totalAchievements,
    unlockedAchievements,
    claimedRewards,
    totalRewardPointsEarned,
    remainingToUnlock: totalAchievements - unlockedAchievements,
  };
};

export const UserAchievement = mongoose.model('UserAchievement', userAchievementSchema);
export default UserAchievement;