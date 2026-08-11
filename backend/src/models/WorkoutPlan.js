// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\WorkoutPlan.js
import mongoose from 'mongoose';

const planExerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sets: { type: Number, required: true, min: 1 },
  targetReps: { type: String, required: true }, // e.g., "8-10", "10-12", "to failure"
  restSeconds: { type: Number, default: 60, min: 0 },
  targetRpe: { type: Number, min: 1, max: 10 }, // Target RPE
  targetWeightKg: Number, // Suggested weight
  tempo: String, // e.g., "3-1-1-0"
  notes: String,
  order: { type: Number, default: 0 },
  // Alternatives if equipment not available
  alternatives: [{
    name: String,
    equipmentRequired: [String],
  }],
  // Muscle groups
  primaryMuscles: [String],
  secondaryMuscles: [String],
  // Exercise metadata
  equipmentRequired: [String],
  difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'] },
  hasVideo: { type: Boolean, default: false },
  videoUrl: String,
  // AI Form feedback
  hasAiForm: { type: Boolean, default: false },
}, { _id: false });

const workoutDaySchema = new mongoose.Schema({
  dayNumber: { type: Number, required: true, min: 1 }, // 1-based
  dayName: String, // e.g., "Monday", "Push Day"
  focus: String, // e.g., "Upper Body Push", "Legs", "Active Recovery"
  exercises: [planExerciseSchema],
  estimatedDurationMinutes: Number,
  estimatedCaloriesBurned: Number,
  isRestDay: { type: Boolean, default: false },
  // Cardio for the day
  cardio: {
    type: { type: String, enum: ['hiit', 'steady_state', 'walking', 'cycling', 'rowing', 'none'] },
    durationMinutes: Number,
    intensity: { type: String, enum: ['low', 'moderate', 'high'] },
  },
  // Notes for the day
  notes: String,
}, { _id: false });

const workoutPlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // Plan info
  name: { type: String, required: true },
  description: String,
  workoutType: {
    type: String,
    enum: ['strength', 'hypertrophy', 'power', 'endurance', 'hiit', 'mixed', 'recomposition'],
    required: true,
  },
  // Structure
  daysPerWeek: { type: Number, required: true, min: 1, max: 7 },
  weeksDuration: { type: Number, required: true, min: 1, max: 52 },
  workoutDays: [workoutDaySchema], // Length = daysPerWeek
  // Difficulty & Progression
  difficultyLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner',
  },
  progressionType: {
    type: String,
    enum: ['linear', 'undulating', 'block', 'auto'],
    default: 'linear',
  },
  // Equipment
  equipmentRequired: [{
    type: String,
    enum: [
      'none', 'dumbbells', 'barbell', 'kettlebells', 'resistance_bands',
      'pull_up_bar', 'bench', 'cable_machine', 'cardio_machine', 'full_gym'
    ],
  }],
  // Schedule
  startDate: { type: Date, required: true },
  endDate: Date, // Calculated from startDate + weeksDuration
  // Current status
  isActive: { type: Boolean, default: true },
  currentWeek: { type: Number, default: 1 },
  currentDay: { type: Number, default: 1 }, // 1 to daysPerWeek
  // Progress tracking
  completedWorkouts: { type: Number, default: 0 },
  missedWorkouts: { type: Number, default: 0 },
  lastWorkoutDate: Date,
  // Adaptive adjustments
  autoAdjust: { type: Boolean, default: true },
  adjustments: [{
    date: { type: Date, default: Date.now },
    reason: String, // 'missed_workout', 'low_rpe', 'high_rpe', 'equipment_change', 'manual'
    changes: mongoose.Schema.Types.Mixed,
  }],
  // Metadata
  createdBy: {
    type: String,
    enum: ['user', 'ai', 'trainer', 'template'],
    default: 'ai',
  },
  templateId: String, // If created from template
  tags: [String],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
workoutPlanSchema.index({ userId: 1, isActive: 1 });
workoutPlanSchema.index({ userId: 1, startDate: -1 });

// Virtual for user
workoutPlanSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for workout logs
workoutPlanSchema.virtual('workoutLogs', {
  ref: 'ActivityLog',
  localField: '_id',
  foreignField: 'planId',
});

// Pre-save to calculate end date
workoutPlanSchema.pre('save', function(next) {
  if (this.isNew || this.isModified('startDate') || this.isModified('weeksDuration')) {
    this.endDate = new Date(this.startDate);
    this.endDate.setDate(this.endDate.getDate() + (this.weeksDuration * 7) - 1);
  }
  next();
});

// Method to get today's workout
workoutPlanSchema.methods.getTodaysWorkout = function() {
  if (!this.isActive) return null;

  const today = new Date();
  const start = new Date(this.startDate);
  const diffDays = Math.floor((today - start) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return null; // Plan hasn't started

  const dayIndex = diffDays % this.daysPerWeek;
  const weekNumber = Math.floor(diffDays / this.daysPerWeek) + 1;

  if (weekNumber > this.weeksDuration) {
    return { completed: true, message: 'Plan completed!' };
  }

  const workoutDay = this.workoutDays[dayIndex];
  if (!workoutDay) return null;

  return {
    day: workoutDay,
    dayIndex,
    weekNumber,
    isRestDay: workoutDay.isRestDay,
    planProgress: Math.round((diffDays / (this.weeksDuration * this.daysPerWeek)) * 100),
  };
};

// Method to get workout for specific date
workoutPlanSchema.methods.getWorkoutForDate = function(date) {
  const targetDate = new Date(date);
  const start = new Date(this.startDate);
  const diffDays = Math.floor((targetDate - start) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return null;

  const dayIndex = diffDays % this.daysPerWeek;
  const weekNumber = Math.floor(diffDays / this.daysPerWeek) + 1;

  if (weekNumber > this.weeksDuration) return null;

  return {
    day: this.workoutDays[dayIndex],
    dayIndex,
    weekNumber,
  };
};

// Method to mark workout as completed
workoutPlanSchema.methods.markWorkoutCompleted = function(date = new Date(), workoutLogId) {
  this.completedWorkouts += 1;
  this.lastWorkoutDate = date;

  // Advance to next day
  this.currentDay += 1;
  if (this.currentDay > this.daysPerWeek) {
    this.currentDay = 1;
    this.currentWeek += 1;
  }

  // Check if plan is complete
  if (this.currentWeek > this.weeksDuration) {
    this.isActive = false;
  }

  return this.save();
};

// Method to handle missed workout
workoutPlanSchema.methods.handleMissedWorkout = function(date = new Date()) {
  this.missedWorkouts += 1;

  if (this.autoAdjust && this.missedWorkouts > 2) {
    // Add adjustment to extend plan or reduce intensity
    this.adjustments.push({
      date: new Date(),
      reason: 'missed_workout',
      changes: { extendedByDays: this.missedWorkouts },
    });
    this.weeksDuration += 1;
    this.endDate = new Date(this.endDate);
    this.endDate.setDate(this.endDate.getDate() + 7);
  }

  return this.save();
};

// Method to adjust for equipment change
workoutPlanSchema.methods.adjustForEquipment = function(newEquipment) {
  const oldEquipment = [...this.equipmentRequired];
  this.equipmentRequired = newEquipment;

  this.adjustments.push({
    date: new Date(),
    reason: 'equipment_change',
    changes: { oldEquipment, newEquipment },
  });

  // Update exercises that require removed equipment
  this.workoutDays.forEach(day => {
    day.exercises.forEach(exercise => {
      const missingEquipment = exercise.equipmentRequired.filter(
        eq => !newEquipment.includes(eq)
      );
      if (missingEquipment.length > 0 && exercise.alternatives.length > 0) {
        // Find alternative that matches available equipment
        const alternative = exercise.alternatives.find(alt =>
          alt.equipmentRequired.every(eq => newEquipment.includes(eq))
        );
        if (alternative) {
          exercise.name = alternative.name;
          exercise.equipmentRequired = alternative.equipmentRequired;
        }
      }
    });
  });

  return this.save();
};

// Static method to create plan from template
workoutPlanSchema.statics.createFromTemplate = async function(template, userId, startDate) {
  const plan = new this({
    userId,
    name: template.name,
    description: template.description,
    workoutType: template.workoutType,
    daysPerWeek: template.daysPerWeek,
    weeksDuration: template.weeksDuration,
    workoutDays: template.workoutDays,
    difficultyLevel: template.difficultyLevel,
    progressionType: template.progressionType,
    equipmentRequired: template.equipmentRequired,
    startDate: startDate || new Date(),
    createdBy: 'template',
    templateId: template._id.toString(),
    tags: template.tags,
  });

  return plan.save();
};

// Static method to get active plan for user
workoutPlanSchema.statics.getActivePlan = async function(userId) {
  return this.findOne({ userId, isActive: true }).sort({ startDate: -1 }).lean();
};

export const WorkoutPlan = mongoose.model('WorkoutPlan', workoutPlanSchema);
export default WorkoutPlan;