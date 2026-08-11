// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\WeightLog.js
import mongoose from 'mongoose';

const weightLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // Weight measurement
  weightKg: { type: Number, required: true, min: 20, max: 300 },
  // Body composition (optional)
  bodyFatPercentage: { type: Number, min: 3, max: 50 },
  muscleMassKg: { type: Number, min: 10, max: 150 },
  boneMassKg: { type: Number, min: 1, max: 10 },
  waterPercentage: { type: Number, min: 30, max: 80 },
  visceralFatRating: { type: Number, min: 1, max: 59 },
  // Measurements (cm)
  measurements: {
    chest: Number,
    waist: Number,
    hips: Number,
    leftArm: Number,
    rightArm: Number,
    leftThigh: Number,
    rightThigh: Number,
    leftCalf: Number,
    rightCalf: Number,
    neck: Number,
  },
  // Progress photos
  photos: [{
    url: String,
    type: { type: String, enum: ['front', 'side', 'back', 'progress'] },
    isPrivate: { type: Boolean, default: true },
  }],
  // Context
  loggedAt: { type: Date, required: true, default: Date.now },
  timeOfDay: { type: String, enum: ['morning', 'afternoon', 'evening', 'post_workout'], default: 'morning' },
  conditions: {
    fasted: { type: Boolean, default: true },
    hydrated: { type: Boolean, default: true },
    afterBathroom: { type: Boolean, default: true },
    sameClothes: { type: Boolean, default: true },
  },
  // Source
  source: {
    type: String,
    enum: ['manual', 'smart_scale', 'apple_health', 'google_fit', 'fitbit', 'withings', 'trainer'],
    default: 'manual',
  },
  // Notes
  notes: String,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
weightLogSchema.index({ userId: 1, loggedAt: -1 });
weightLogSchema.index({ userId: 1, loggedAt: 1 });

// Virtual for user
weightLogSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for BMI
weightLogSchema.virtual('bmi').get(function() {
  // This would need user's height from profile
  return null; // Calculated in service layer
});

// Method to get weight change from previous log
weightLogSchema.methods.getWeightChange = async function() {
  const previous = await this.constructor.findOne({
    userId: this.userId,
    loggedAt: { $lt: this.loggedAt },
  }).sort({ loggedAt: -1 }).lean();

  if (!previous) return null;

  return {
    changeKg: Math.round((this.weightKg - previous.weightKg) * 100) / 100,
    changePercent: Math.round(((this.weightKg - previous.weightKg) / previous.weightKg) * 10000) / 100,
    daysSinceLastLog: Math.floor((this.loggedAt - previous.loggedAt) / (1000 * 60 * 60 * 24)),
  };
};

// Static method to get weight trend
weightLogSchema.statics.getWeightTrend = async function(userId, days = 90) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const logs = await this.find({
    userId,
    loggedAt: { $gte: startDate },
  }).sort({ loggedAt: 1 }).lean();

  if (logs.length < 2) return null;

  const firstWeight = logs[0].weightKg;
  const lastWeight = logs[logs.length - 1].weightKg;
  const totalChange = lastWeight - firstWeight;

  // Weekly average change
  const weeks = days / 7;
  const weeklyChange = totalChange / weeks;

  // Trend direction
  let trend = 'stable';
  if (totalChange > 0.5) trend = 'gaining';
  else if (totalChange < -0.5) trend = 'losing';

  return {
    period: { start: logs[0].loggedAt, end: logs[logs.length - 1].loggedAt, days },
    dataPoints: logs.length,
    startWeight: firstWeight,
    currentWeight: lastWeight,
    totalChangeKg: Math.round(totalChange * 100) / 100,
    totalChangePercent: Math.round((totalChange / firstWeight) * 10000) / 100,
    weeklyChangeKg: Math.round(weeklyChange * 100) / 100,
    trend,
    logs: logs.map(l => ({
      date: l.loggedAt,
      weight: l.weightKg,
      bodyFat: l.bodyFatPercentage,
      source: l.source,
    })),
  };
};

// Static method to get latest weight
weightLogSchema.statics.getLatestWeight = async function(userId) {
  return this.findOne({ userId }).sort({ loggedAt: -1 }).lean();
};

// Static method to get weekly averages
weightLogSchema.statics.getWeeklyAverages = async function(userId, weeks = 12) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - (weeks * 7));

  const logs = await this.find({
    userId,
    loggedAt: { $gte: startDate },
  }).sort({ loggedAt: 1 }).lean();

  // Group by week
  const weeklyData = {};
  logs.forEach(log => {
    const weekStart = new Date(log.loggedAt);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Sunday
    weekStart.setHours(0, 0, 0, 0);
    const key = weekStart.toISOString().split('T')[0];

    if (!weeklyData[key]) {
      weeklyData[key] = { weights: [], bodyFats: [], count: 0 };
    }
    weeklyData[key].weights.push(log.weightKg);
    if (log.bodyFatPercentage) weeklyData[key].bodyFats.push(log.bodyFatPercentage);
    weeklyData[key].count++;
  });

  return Object.entries(weeklyData).map(([week, data]) => ({
    weekStart: week,
    avgWeight: Math.round(data.weights.reduce((a, b) => a + b, 0) / data.weights.length * 100) / 100,
    avgBodyFat: data.bodyFats.length > 0
      ? Math.round(data.bodyFats.reduce((a, b) => a + b, 0) / data.bodyFats.length * 10) / 10
      : null,
    logCount: data.count,
  }));
};

export const WeightLog = mongoose.model('WeightLog', weightLogSchema);
export default WeightLog;