// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\ActivityLog.js
import mongoose from 'mongoose';

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sets: { type: Number, required: true, min: 1 },
  targetReps: { type: String }, // e.g., "8-10", "to failure"
  restSeconds: { type: Number, default: 60 },
  completedSets: { type: Number, default: 0 },
  actualReps: [Number], // per set
  actualWeightKg: [Number], // per set
  rpe: [Number], // Rate of Perceived Exertion per set (1-10)
  hasAiForm: { type: Boolean, default: false },
  formAnalysisId: { type: mongoose.Schema.Types.ObjectId, ref: 'FormAnalysis' },
  notes: String,
  order: { type: Number, default: 0 },
}, { _id: false });

const activityLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // Type of activity
  type: {
    type: String,
    enum: ['workout', 'cardio', 'steps', 'sport', 'other'],
    required: true,
  },
  // Workout details
  workoutType: {
    type: String,
    enum: ['strength', 'hypertrophy', 'power', 'endurance', 'hiit', 'mobility', 'mixed'],
  },
  workoutName: String,
  exercises: [exerciseSchema],
  durationMinutes: { type: Number, min: 1 },
  caloriesBurned: { type: Number, min: 0 },
  // Cardio specifics
  distanceKm: Number,
  paceMinPerKm: Number,
  heartRateAvg: Number,
  heartRateMax: Number,
  // Steps
  stepCount: Number,
  // General
  startedAt: { type: Date, required: true, default: Date.now },
  completedAt: Date,
  // Perceived exertion (1-10)
  rpe: { type: Number, min: 1, max: 10 },
  // Mood/energy
  energyLevel: { type: Number, min: 1, max: 10 },
  mood: { type: Number, min: 1, max: 10 },
  // Notes
  notes: String,
  // Source
  source: {
    type: String,
    enum: ['manual', 'apple_health', 'google_fit', 'garmin', 'fitbit', 'wearable'],
    default: 'manual',
  },
  // AI Form Feedback
  hasFormAnalysis: { type: Boolean, default: false },
  // Completion status
  isCompleted: { type: Boolean, default: false },
  // Adaptive plan reference
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutPlan' },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
activityLogSchema.index({ userId: 1, startedAt: -1 });
activityLogSchema.index({ userId: 1, type: 1, startedAt: -1 });
activityLogSchema.index({ userId: 1, isCompleted: 1 });

// Virtual for user
activityLogSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for form analysis
activityLogSchema.virtual('formAnalysis', {
  ref: 'FormAnalysis',
  localField: '_id',
  foreignField: 'workoutLogId',
  justOne: false,
});

// Method to calculate total volume (weight * reps * sets)
activityLogSchema.methods.calculateVolume = function() {
  if (!this.exercises || this.exercises.length === 0) return 0;

  return this.exercises.reduce((total, exercise) => {
    if (!exercise.actualWeightKg || !exercise.actualReps) return total;
    const exerciseVolume = exercise.actualWeightKg.reduce((sum, weight, i) => {
      const reps = exercise.actualReps[i] || 0;
      return sum + (weight * reps);
    }, 0);
    return total + exerciseVolume;
  }, 0);
};

// Method to calculate workout intensity score
activityLogSchema.methods.calculateIntensityScore = function() {
  if (!this.exercises || this.exercises.length === 0) return 0;

  const totalSets = this.exercises.reduce((sum, ex) => sum + (ex.completedSets || 0), 0);
  const avgRpe = this.exercises.reduce((sum, ex) => {
    if (!ex.rpe || ex.rpe.length === 0) return sum;
    const avg = ex.rpe.reduce((a, b) => a + b, 0) / ex.rpe.length;
    return sum + avg;
  }, 0) / Math.max(1, this.exercises.filter(ex => ex.rpe && ex.rpe.length > 0).length);

  return Math.round((totalSets * (avgRpe || 5)) * 10) / 10;
};

// Static method to get weekly stats
activityLogSchema.statics.getWeeklyStats = async function(userId, startDate, endDate) {
  const stats = await this.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        startedAt: { $gte: startDate, $lte: endDate },
        isCompleted: true,
      },
    },
    {
      $group: {
        _id: null,
        totalWorkouts: { $sum: 1 },
        totalDuration: { $sum: '$durationMinutes' },
        totalCalories: { $sum: '$caloriesBurned' },
        totalVolume: { $sum: { $sum: '$exercises.actualWeightKg' } }, // Simplified
        avgRpe: { $avg: '$rpe' },
        workoutTypes: { $push: '$workoutType' },
      },
    },
  ]);

  return stats[0] || {
    totalWorkouts: 0,
    totalDuration: 0,
    totalCalories: 0,
    totalVolume: 0,
    avgRpe: 0,
    workoutTypes: [],
  };
};

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
export default ActivityLog;