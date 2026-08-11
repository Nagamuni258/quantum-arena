// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\services\profileService.js
import { UserProfile, GoalSettings, WeightLog } from '../models/index.js';

class ProfileService {
  // Calculate BMR using Mifflin-St Jeor equation
  calculateBMR(profile) {
    if (!profile.weightKg || !profile.heightCm || !profile.age || !profile.gender) {
      return null;
    }

    let bmr;
    if (profile.gender === 'male') {
      bmr = (10 * profile.weightKg) + (6.25 * profile.heightCm) - (5 * profile.age) + 5;
    } else {
      bmr = (10 * profile.weightKg) + (6.25 * profile.heightCm) - (5 * profile.age) - 161;
    }
    return Math.round(bmr);
  }

  // Calculate TDEE
  calculateTDEE(profile) {
    const bmr = this.calculateBMR(profile);
    if (!bmr) return null;

    const activityMultipliers = {
      sedentary: 1.2,
      lightly_active: 1.375,
      moderately_active: 1.55,
      very_active: 1.725,
      extremely_active: 1.9,
    };

    const multiplier = activityMultipliers[profile.activityLevel] || 1.2;
    return Math.round(bmr * multiplier);
  }

  // Calculate macro targets based on goal
  calculateMacroTargets(profile) {
    const tdee = this.calculateTDEE(profile);
    if (!tdee) return null;

    let calorieTarget = tdee;

    // Adjust based on goal
    switch (profile.goalType) {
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

    switch (profile.goalType) {
      case 'weight_loss':
        proteinRatio = 0.35;
        carbRatio = 0.30;
        fatRatio = 0.35;
        break;
      case 'muscle_gain':
        proteinRatio = 0.30;
        carbRatio = 0.45;
        fatRatio = 0.25;
        break;
      case 'recomposition':
        proteinRatio = 0.40;
        carbRatio = 0.30;
        fatRatio = 0.30;
        break;
      case 'endurance':
        proteinRatio = 0.25;
        carbRatio = 0.55;
        fatRatio = 0.20;
        break;
      case 'maintenance':
      default:
        proteinRatio = 0.30;
        carbRatio = 0.40;
        fatRatio = 0.30;
    }

    const proteinTargetG = Math.round((calorieTarget * proteinRatio) / 4);
    const carbTargetG = Math.round((calorieTarget * carbRatio) / 4);
    const fatTargetG = Math.round((calorieTarget * fatRatio) / 9);

    // Water target: 35ml per kg bodyweight
    const waterTargetL = profile.weightKg ? Math.round((profile.weightKg * 35) / 1000 * 10) / 10 : 3.0;

    // Step target based on activity level
    const stepTargets = {
      sedentary: 5000,
      lightly_active: 7500,
      moderately_active: 10000,
      very_active: 12500,
      extremely_active: 15000,
    };

    return {
      bmr: this.calculateBMR(profile),
      tdee,
      dailyCalorieTarget: Math.round(calorieTarget),
      proteinTargetG,
      carbTargetG,
      fatTargetG,
      waterTargetL,
      stepTarget: stepTargets[profile.activityLevel] || 10000,
      macroRatios: {
        protein: Math.round(proteinRatio * 100),
        carbs: Math.round(carbRatio * 100),
        fat: Math.round(fatRatio * 100),
      },
    };
  }

  // Update calculated fields on profile
  async updateCalculatedFields(userId) {
    const profile = await UserProfile.findOne({ userId });
    if (!profile) return null;

    const calculated = this.calculateMacroTargets(profile);
    if (calculated) {
      profile.bmr = calculated.bmr;
      profile.tdee = calculated.tdee;
      profile.dailyCalorieTarget = calculated.dailyCalorieTarget;
      profile.proteinTargetG = calculated.proteinTargetG;
      profile.carbTargetG = calculated.carbTargetG;
      profile.fatTargetG = calculated.fatTargetG;
      profile.waterTargetL = calculated.waterTargetL;
      profile.stepTarget = calculated.stepTarget;
      await profile.save();
    }

    return calculated;
  }

  // Get or create profile
  async getOrCreateProfile(userId) {
    let profile = await UserProfile.findOne({ userId });
    if (!profile) {
      profile = new UserProfile({ userId });
      await profile.save();
    }
    return profile;
  }

  // Update profile with biometrics and recalculate
  async updateProfile(userId, updates) {
    const profile = await this.getOrCreateProfile(userId);

    // Update fields
    Object.keys(updates).forEach(key => {
      if (key !== 'userId' && key !== '_id' && key !== 'createdAt' && key !== 'updatedAt') {
        profile[key] = updates[key];
      }
    });

    // Check if onboarding is complete
    const requiredFields = ['age', 'heightCm', 'weightKg', 'gender', 'fitnessLevel', 'activityLevel', 'goalType'];
    const hasAllRequired = requiredFields.every(field => profile[field] != null);
    if (hasAllRequired && !profile.isOnboardingComplete) {
      profile.isOnboardingComplete = true;
      profile.onboardingCompletedAt = new Date();
    }

    // Recalculate
    const calculated = this.calculateMacroTargets(profile);
    if (calculated) {
      profile.bmr = calculated.bmr;
      profile.tdee = calculated.tdee;
      profile.dailyCalorieTarget = calculated.dailyCalorieTarget;
      profile.proteinTargetG = calculated.proteinTargetG;
      profile.carbTargetG = calculated.carbTargetG;
      profile.fatTargetG = calculated.fatTargetG;
      profile.waterTargetL = calculated.waterTargetL;
      profile.stepTarget = calculated.stepTarget;
    }

    await profile.save();
    return profile;
  }

  // Get profile with calculated fields
  async getProfileWithCalculations(userId) {
    const profile = await this.getOrCreateProfile(userId);
    const calculated = this.calculateMacroTargets(profile);

    return {
      ...profile.toObject(),
      calculated: calculated || {},
    };
  }

  // Calculate goal timeline and requirements
  async calculateGoalPlan(userId) {
    const profile = await this.getOrCreateProfile(userId);
    const activeGoal = await GoalSettings.findOne({ userId, isActive: true });

    if (!activeGoal) return null;

    const currentWeight = profile.weightKg || activeGoal.startingWeightKg;
    const targetWeight = activeGoal.targetWeightKg;
    const weightDiff = targetWeight - currentWeight;

    const weeklyChange = activeGoal.weeklyWeightChangeTargetKg || 0.5;
    const weeksNeeded = Math.ceil(Math.abs(weightDiff) / weeklyChange);
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + (weeksNeeded * 7));

    const dailyCalorieAdjustment = weeklyChange * 7700 / 7; // 7700 kcal per kg fat

    return {
      currentWeight,
      targetWeight,
      weightDifference: Math.round(weightDiff * 100) / 100,
      weeklyTargetChange: weeklyChange,
      weeksNeeded,
      estimatedTargetDate: targetDate,
      dailyCalorieAdjustment: Math.round(dailyCalorieAdjustment),
      isWeightLoss: weightDiff < 0,
      isWeightGain: weightDiff > 0,
    };
  }

  // Calculate BMI
  calculateBMI(weightKg, heightCm) {
    if (!weightKg || !heightCm) return null;
    const heightM = heightCm / 100;
    return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  }

  // Get BMI category
  getBMICategory(bmi) {
    if (!bmi) return 'unknown';
    if (bmi < 18.5) return 'underweight';
    if (bmi < 25) return 'normal';
    if (bmi < 30) return 'overweight';
    if (bmi < 35) return 'obese_class_1';
    if (bmi < 40) return 'obese_class_2';
    return 'obese_class_3';
  }

  // Calculate ideal weight range (using BMI 18.5-24.9)
  calculateIdealWeightRange(heightCm) {
    if (!heightCm) return null;
    const heightM = heightCm / 100;
    const minWeight = Math.round(18.5 * heightM * heightM * 10) / 10;
    const maxWeight = Math.round(24.9 * heightM * heightM * 10) / 10;
    return { min: minWeight, max: maxWeight };
  }

  // Calculate body fat percentage estimates (using Navy method)
  calculateBodyFatNavy(gender, heightCm, neckCm, waistCm, hipCm = null) {
    if (!gender || !heightCm || !neckCm || !waistCm) return null;

    let bodyFat;
    if (gender === 'male') {
      bodyFat = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450;
    } else {
      if (!hipCm) return null;
      bodyFat = 495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.22100 * Math.log10(heightCm)) - 450;
    }

    return Math.round(bodyFat * 10) / 10;
  }

  // Get daily nutrient targets for display
  async getDailyNutrientTargets(userId) {
    const profile = await this.getOrCreateProfile(userId);
    const calculated = this.calculateMacroTargets(profile);

    if (!calculated) return null;

    return {
      calories: calculated.dailyCalorieTarget,
      protein: calculated.proteinTargetG,
      carbs: calculated.carbTargetG,
      fat: calculated.fatTargetG,
      fiber: Math.round(calculated.dailyCalorieTarget / 1000 * 14), // 14g per 1000 kcal
      water: calculated.waterTargetL,
      steps: calculated.stepTarget,
       macroRatios: calculated.macroRatios,
     };
  }

  // Calculate goal timeline based on current weight and target
  calculateGoalTimeline(userId, goals) {
    const weeklyChange = GoalSettings.getRecommendedWeeklyChange(goals.goalType);
    if (weeklyChange === 0) {
      return { weeksNeeded: null, message: 'Maintenance goal - no weight change needed' };
    }

    const totalChange = Math.abs(goals.totalWeightChangeKg);
    const weeksNeeded = Math.ceil(totalChange / weeklyChange);

    return {
      weeklyChangeKg: weeklyChange,
      weeksNeeded,
      estimatedFinishDate: new Date(Date.now() + weeksNeeded * 7 * 24 * 60 * 60 * 1000),
      totalChangeNeeded: totalChange,
    };
  }
}

export const profileService = new ProfileService();
export default profileService;