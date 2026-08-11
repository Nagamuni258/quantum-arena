// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\UserProfile.js
import mongoose from 'mongoose';

const userProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  // Biometrics
  age: {
    type: Number,
    min: 13,
    max: 100,
  },
  heightCm: {
    type: Number,
    min: 50,
    max: 250,
  },
  weightKg: {
    type: Number,
    min: 20,
    max: 300,
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
  },
  // Body measurements
  bodyFatPercentage: {
    type: Number,
    min: 3,
    max: 50,
  },
  muscleMassKg: {
    type: Number,
    min: 10,
    max: 150,
  },
  // Fitness assessment
  fitnessLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'elite'],
    default: 'beginner',
  },
  activityLevel: {
    type: String,
    enum: ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extremely_active'],
    default: 'sedentary',
  },
  // Goals
  goalType: {
    type: String,
    enum: ['weight_loss', 'muscle_gain', 'endurance', 'maintenance', 'recomposition'],
    default: 'maintenance',
  },
  targetWeightKg: {
    type: Number,
    min: 30,
    max: 200,
  },
  targetDate: {
    type: Date,
  },
  weeklyWorkoutTarget: {
    type: Number,
    min: 1,
    max: 14,
    default: 3,
  },
  // Equipment
  equipmentAvailable: [{
    type: String,
    enum: [
      'none', 'dumbbells', 'barbell', 'kettlebells', 'resistance_bands',
      'pull_up_bar', 'bench', 'cable_machine', 'cardio_machine', 'full_gym'
    ],
  }],
  // Preferences
  preferredWorkoutDuration: {
    type: Number, // minutes
    min: 15,
    max: 180,
    default: 45,
  },
  preferredWorkoutDays: [{
    type: Number, // 0 = Sunday, 6 = Saturday
    min: 0,
    max: 6,
  }],
  dietaryRestrictions: [{
    type: String,
    enum: ['vegan', 'vegetarian', 'keto', 'paleo', 'gluten_free', 'dairy_free', 'nut_free', 'halal', 'kosher'],
  }],
  allergies: [String],
  // Calculated fields (updated by services)
  bmr: Number, // Basal Metabolic Rate
  tdee: Number, // Total Daily Energy Expenditure
  dailyCalorieTarget: Number,
  proteinTargetG: Number,
  carbTargetG: Number,
  fatTargetG: Number,
  waterTargetL: Number,
  stepTarget: {
    type: Number,
    default: 10000,
  },
  // Step length for distance calculation
  stepLengthCm: {
    type: Number,
    default: 70,
  },
  // Onboarding completion
  isOnboardingComplete: {
    type: Boolean,
    default: false,
  },
  onboardingCompletedAt: Date,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
userProfileSchema.index({ userId: 1 });

// Virtual for user
userProfileSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for weight history
userProfileSchema.virtual('weightHistory', {
  ref: 'WeightLog',
  localField: 'userId',
  foreignField: 'userId',
});

// Method to calculate BMR using Mifflin-St Jeor equation
userProfileSchema.methods.calculateBMR = function() {
  if (!this.weightKg || !this.heightCm || !this.age || !this.gender) {
    return null;
  }

  let bmr;
  if (this.gender === 'male') {
    bmr = (10 * this.weightKg) + (6.25 * this.heightCm) - (5 * this.age) + 5;
  } else {
    bmr = (10 * this.weightKg) + (6.25 * this.heightCm) - (5 * this.age) - 161;
  }
  return Math.round(bmr);
};

// Method to calculate TDEE
userProfileSchema.methods.calculateTDEE = function() {
  const bmr = this.calculateBMR();
  if (!bmr) return null;

  const activityMultipliers = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
    extremely_active: 1.9,
  };

  const multiplier = activityMultipliers[this.activityLevel] || 1.2;
  return Math.round(bmr * multiplier);
};

// Method to calculate macro targets based on goal
userProfileSchema.methods.calculateMacroTargets = function() {
  const tdee = this.calculateTDEE();
  if (!tdee) return null;

  let calorieTarget = tdee;

  // Adjust based on goal
  switch (this.goalType) {
    case 'weight_loss':
      calorieTarget = tdee - 500; // ~0.5kg/week loss
      break;
    case 'muscle_gain':
      calorieTarget = tdee + 300; // Moderate surplus
      break;
    case 'recomposition':
      calorieTarget = tdee - 200; // Slight deficit with high protein
      break;
    case 'endurance':
      calorieTarget = tdee + 200; // Slight surplus for fuel
      break;
    case 'maintenance':
    default:
      calorieTarget = tdee;
  }

  // Ensure minimum calories
  calorieTarget = Math.max(calorieTarget, 1200);

  // Macro splits based on goal
  let proteinRatio, carbRatio, fatRatio;

  switch (this.goalType) {
    case 'weight_loss':
      proteinRatio = 0.35; // High protein for muscle preservation
      carbRatio = 0.30;
      fatRatio = 0.35;
      break;
    case 'muscle_gain':
      proteinRatio = 0.30;
      carbRatio = 0.45; // Higher carbs for glycogen
      fatRatio = 0.25;
      break;
    case 'recomposition':
      proteinRatio = 0.40; // Very high protein
      carbRatio = 0.30;
      fatRatio = 0.30;
      break;
    case 'endurance':
      proteinRatio = 0.25;
      carbRatio = 0.55; // High carbs for endurance
      fatRatio = 0.20;
      break;
    case 'maintenance':
    default:
      proteinRatio = 0.30;
      carbRatio = 0.40;
      fatRatio = 0.30;
  }

  const proteinTargetG = Math.round((calorieTarget * proteinRatio) / 4); // 4 cal/g
  const carbTargetG = Math.round((calorieTarget * carbRatio) / 4);
  const fatTargetG = Math.round((calorieTarget * fatRatio) / 9); // 9 cal/g

  // Water target: 35ml per kg bodyweight
  const waterTargetL = this.weightKg ? Math.round((this.weightKg * 35) / 1000 * 10) / 10 : 3.0;

  return {
    dailyCalorieTarget: Math.round(calorieTarget),
    proteinTargetG,
    carbTargetG,
    fatTargetG,
    waterTargetL,
  };
};

// Method to update calculated fields
userProfileSchema.methods.updateCalculatedFields = function() {
  this.bmr = this.calculateBMR();
  this.tdee = this.calculateTDEE();

  const macros = this.calculateMacroTargets();
  if (macros) {
    this.dailyCalorieTarget = macros.dailyCalorieTarget;
    this.proteinTargetG = macros.proteinTargetG;
    this.carbTargetG = macros.carbTargetG;
    this.fatTargetG = macros.fatTargetG;
    this.waterTargetL = macros.waterTargetL;
  }
};

export const UserProfile = mongoose.model('UserProfile', userProfileSchema);
export default UserProfile;