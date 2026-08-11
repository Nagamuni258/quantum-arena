// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\services\workoutService.js
import mongoose from 'mongoose';
import { ActivityLog, WorkoutPlan, UserProfile, UserAchievement } from '../models/index.js';
import { profileService } from './profileService.js';

class WorkoutService {
  // Log a workout
  async logWorkout(userId, workoutData) {
    const profile = await UserProfile.findOne({ userId });
    const targets = profile ? profileService.calculateMacroTargets(profile) : null;

    const activityLog = new ActivityLog({
      userId,
      type: workoutData.type || 'workout',
      workoutType: workoutData.workoutType,
      workoutName: workoutData.workoutName,
      exercises: workoutData.exercises || [],
      durationMinutes: workoutData.durationMinutes,
      caloriesBurned: workoutData.caloriesBurned || this.estimateCaloriesBurned(workoutData, profile),
      distanceKm: workoutData.distanceKm,
      paceMinPerKm: workoutData.paceMinPerKm,
      heartRateAvg: workoutData.heartRateAvg,
      heartRateMax: workoutData.heartRateMax,
      stepCount: workoutData.stepCount,
      startedAt: workoutData.startedAt || new Date(),
      completedAt: workoutData.completedAt || new Date(),
      rpe: workoutData.rpe,
      energyLevel: workoutData.energyLevel,
      mood: workoutData.mood,
      notes: workoutData.notes,
      source: workoutData.source || 'manual',
      hasFormAnalysis: workoutData.hasFormAnalysis || false,
      isCompleted: true,
      planId: workoutData.planId,
    });

    await activityLog.save();

    // Update workout plan progress if linked
    if (workoutData.planId) {
      await WorkoutPlan.findByIdAndUpdate(workoutData.planId, {
        $inc: { completedWorkouts: 1 },
        $set: { lastWorkoutDate: new Date() },
      });
    }

    // Update achievements
    await this.updateWorkoutAchievements(userId);

    // Return with analysis
    const volume = activityLog.calculateVolume();
    const intensityScore = activityLog.calculateIntensityScore();

    return {
      log: activityLog,
      analysis: {
        volume,
        intensityScore,
        durationMinutes: activityLog.durationMinutes,
        caloriesBurned: activityLog.caloriesBurned,
      },
    };
  }

  // Estimate calories burned based on workout
  estimateCaloriesBurned(workoutData, profile) {
    if (!profile || !profile.weightKg) return 0;

    const weightKg = profile.weightKg;
    const durationHours = (workoutData.durationMinutes || 45) / 60;

    // MET values for different workout types
    const metValues = {
      strength: 6.0,
      hypertrophy: 5.0,
      power: 6.0,
      endurance: 8.0,
      hiit: 8.5,
      mobility: 2.5,
      mixed: 6.0,
      cardio: 7.0,
    };

    const met = metValues[workoutData.workoutType] || 5.0;
    return Math.round(met * weightKg * durationHours);
  }

  // Get workout history
  async getWorkoutHistory(userId, options = {}) {
    const { limit = 20, skip = 0, type, startDate, endDate } = options;

    const query = { userId, isCompleted: true };
    if (type) query.type = type;
    if (startDate || endDate) {
      query.startedAt = {};
      if (startDate) query.startedAt.$gte = new Date(startDate);
      if (endDate) query.startedAt.$lte = new Date(endDate);
    }

    const workouts = await ActivityLog.find(query)
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await ActivityLog.countDocuments(query);

    return { workouts, total, hasMore: skip + workouts.length < total };
  }

  // Get today's workout (alias for routes)
  async getTodayWorkout(userId) {
    return this.getTodaysWorkout(userId);
  }

  // Get today's activity summary including steps
  async getTodayActivity(userId, date = new Date()) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const logs = await ActivityLog.find({
      userId,
      startedAt: { $gte: startOfDay, $lte: endOfDay },
    }).sort({ startedAt: -1 }).lean();

    const totalSteps = logs.reduce((sum, log) => sum + (log.stepCount || 0), 0);
    const totalDistance = logs.reduce((sum, log) => sum + (log.distanceKm || 0), 0);
    const totalCalories = logs.reduce((sum, log) => sum + (log.caloriesBurned || 0), 0);
    const totalDuration = logs.reduce((sum, log) => sum + (log.durationMinutes || 0), 0);

    return {
      date,
      stepCount: totalSteps,
      distanceKm: Math.round(totalDistance * 10) / 10,
      caloriesBurned: totalCalories,
      activeMinutes: totalDuration,
      activities: logs,
    };
  }

  // Get workout statistics for the user
  async getWorkoutStats(userId, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const stats = await ActivityLog.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          isCompleted: true,
          type: 'workout',
          startedAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: null,
          totalWorkouts: { $sum: 1 },
          totalDuration: { $sum: '$durationMinutes' },
          totalCalories: { $sum: '$caloriesBurned' },
          avgRpe: { $avg: '$rpe' },
          workoutTypes: { $push: '$workoutType' },
        },
      },
    ]);

    let typeBreakdown = {};
    if (stats[0]?.workoutTypes?.length) {
      typeBreakdown = stats[0].workoutTypes.reduce((acc, type) => {
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {});
    }

    const streak = await this.getWorkoutStreak(userId);

    return {
      period: { days, startDate },
      totalWorkouts: stats[0]?.totalWorkouts || 0,
      totalDuration: stats[0]?.totalDuration || 0,
      totalCalories: stats[0]?.totalCalories || 0,
      avgRpe: stats[0]?.avgRpe ? Math.round(stats[0].avgRpe * 10) / 10 : 0,
      workoutTypeBreakdown: typeBreakdown,
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
    };
  }

  // Generate (or regenerate) a workout plan for the user
  async generateWorkoutPlan(userId, planData) {
    const profile = await UserProfile.findOne({ userId });

    const plan = new WorkoutPlan({
      userId,
      name: planData.name || `${profile?.fitnessLevel || 'Beginner'} Plan`,
      description: planData.description || '',
      workoutType: planData.workoutType || profile?.fitnessLevel === 'advanced' ? 'strength' : 'hypertrophy',
      daysPerWeek: planData.daysPerWeek || 3,
      weeksDuration: planData.weeksDuration || 4,
      workoutDays: planData.workoutDays || [],
      difficultyLevel: planData.difficultyLevel || profile?.fitnessLevel || 'beginner',
      progressionType: planData.progressionType || 'linear',
      equipmentRequired: planData.equipmentRequired || profile?.equipmentAvailable || [],
      startDate: planData.startDate || new Date(),
      createdBy: 'ai',
    });

    await plan.save();
    return plan;
  }

  // Get current workout plan (alias)
  async getCurrentPlan(userId) {
    return this.getActivePlan(userId);
  }

  // Update an exercise log entry within a workout
  async updateExerciseLog(userId, exerciseLogId, updates) {
    const workout = await ActivityLog.findOneAndUpdate(
      { _id: exerciseLogId, userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    return workout;
  }

  // Complete a workout log
  async completeWorkout(userId, workoutLogId, completionData = {}) {
    const workout = await ActivityLog.findOneAndUpdate(
      { _id: workoutLogId, userId },
      {
        $set: {
          isCompleted: true,
          completedAt: completionData.completedAt || new Date(),
          caloriesBurned: completionData.caloriesBurned || undefined,
          heartRateAvg: completionData.heartRateAvg || undefined,
          notes: completionData.notes || undefined,
          rpe: completionData.rpe || undefined,
        },
      },
      { new: true, runValidators: true }
    );
    if (!workout) {
      throw new Error('Workout log not found');
    }

    await this.updateWorkoutAchievements(userId);
    return workout;
  }

  // Get weekly workout stats (renamed to keep backward compatibility)
  async getWeeklyStats(userId, weekStart = null) {
    const start = weekStart || new Date();
    start.setDate(start.getDate() - start.getDay()); // Sunday
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);

    return ActivityLog.getWeeklyStats(userId, start, end);
  }

  // Get workout streak
  async getWorkoutStreak(userId) {
    const workouts = await ActivityLog.find({
      userId,
      isCompleted: true,
      type: 'workout',
    }).sort({ startedAt: -1 }).lean();

    if (workouts.length === 0) return { currentStreak: 0, longestStreak: 0 };

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let lastDate = null;

    workouts.forEach(workout => {
      const workoutDate = new Date(workout.startedAt);
      workoutDate.setHours(0, 0, 0, 0);

      if (!lastDate) {
        tempStreak = 1;
      } else {
        const diffDays = Math.floor((lastDate - workoutDate) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          tempStreak++;
        } else if (diffDays > 1) {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
        }
      }
      lastDate = workoutDate;
    });

    longestStreak = Math.max(longestStreak, tempStreak);

    // Check if current streak is active (workout today or yesterday)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const latestWorkoutDate = new Date(workouts[0].startedAt);
    latestWorkoutDate.setHours(0, 0, 0, 0);

    currentStreak = (latestWorkoutDate.getTime() === today.getTime() ||
                     latestWorkoutDate.getTime() === yesterday.getTime()) ? tempStreak : 0;

    return { currentStreak, longestStreak };
  }

  // Update workout-related achievements
  async updateWorkoutAchievements(userId) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Monthly workout count
    const monthStart = new Date(today);
    monthStart.setDate(1);

    const monthlyWorkouts = await ActivityLog.countDocuments({
      userId,
      isCompleted: true,
      type: 'workout',
      startedAt: { $gte: monthStart },
    });

    await UserAchievement.findOneAndUpdate(
      { userId, achievementKey: 'workouts_20_monthly' },
      { $set: { currentProgress: monthlyWorkouts } },
      { upsert: true }
    );

    // Cumulative workouts
    const totalWorkouts = await ActivityLog.countDocuments({
      userId,
      isCompleted: true,
      type: 'workout',
    });

    await UserAchievement.findOneAndUpdate(
      { userId, achievementKey: 'workouts_50_cumulative' },
      { $set: { currentProgress: totalWorkouts } },
      { upsert: true }
    );

    // Workout streak
    const streak = await this.getWorkoutStreak(userId);
    await UserAchievement.findOneAndUpdate(
      { userId, achievementKey: 'workouts_streak_7' },
      { $set: { currentProgress: streak.currentStreak } },
      { upsert: true }
    );

    await UserAchievement.findOneAndUpdate(
      { userId, achievementKey: 'workouts_streak_30' },
      { $set: { currentProgress: streak.currentStreak } },
      { upsert: true }
    );
  }

  // Get active workout plan
  async getActivePlan(userId) {
    return WorkoutPlan.getActivePlan(userId);
  }

  // Get today's workout from active plan
  async getTodaysWorkout(userId) {
    const plan = await this.getActivePlan(userId);
    if (!plan) return null;

    return plan.getTodaysWorkout();
  }

  // Create workout plan
  async createWorkoutPlan(userId, planData) {
    const profile = await UserProfile.findOne({ userId });

    const plan = new WorkoutPlan({
      userId,
      ...planData,
      equipmentRequired: planData.equipmentRequired || profile?.equipmentAvailable || [],
      startDate: planData.startDate || new Date(),
    });

    await plan.save();
    return plan;
  }

  // Mark plan workout as completed
  async completePlanWorkout(userId, planId, workoutLogId) {
    const plan = await WorkoutPlan.findOne({ _id: planId, userId });
    if (!plan) throw new Error('Plan not found');

    return plan.markWorkoutCompleted(new Date(), workoutLogId);
  }

  // Handle missed workout
  async handleMissedWorkout(userId, planId) {
    const plan = await WorkoutPlan.findOne({ _id: planId, userId });
    if (!plan) throw new Error('Plan not found');

    return plan.handleMissedWorkout();
  }

  // Adjust plan for equipment changes
  async adjustPlanEquipment(userId, planId, newEquipment) {
    const plan = await WorkoutPlan.findOne({ _id: planId, userId });
    if (!plan) throw new Error('Plan not found');

    return plan.adjustForEquipment(newEquipment);
  }

  // Get exercise library (could be expanded with database)
  getExerciseLibrary() {
    return {
      strength: [
        { name: 'Barbell Squats', primaryMuscles: ['quadriceps', 'glutes'], equipmentRequired: ['barbell'], difficulty: 'intermediate', hasVideo: true },
        { name: 'Deadlifts', primaryMuscles: ['hamstrings', 'glutes', 'back'], equipmentRequired: ['barbell'], difficulty: 'advanced', hasVideo: true },
        { name: 'Bench Press', primaryMuscles: ['chest', 'triceps', 'shoulders'], equipmentRequired: ['barbell', 'bench'], difficulty: 'intermediate', hasVideo: true },
        { name: 'Overhead Press', primaryMuscles: ['shoulders', 'triceps'], equipmentRequired: ['barbell'], difficulty: 'intermediate', hasVideo: true },
        { name: 'Pull-ups', primaryMuscles: ['back', 'biceps'], equipmentRequired: ['pull_up_bar'], difficulty: 'intermediate', hasVideo: true },
        { name: 'Dumbbell Rows', primaryMuscles: ['back', 'biceps'], equipmentRequired: ['dumbbells'], difficulty: 'beginner', hasVideo: true },
        { name: 'Lunges', primaryMuscles: ['quadriceps', 'glutes'], equipmentRequired: ['dumbbells'], difficulty: 'beginner', hasVideo: true },
        { name: 'Push-ups', primaryMuscles: ['chest', 'triceps', 'shoulders'], equipmentRequired: ['none'], difficulty: 'beginner', hasVideo: true },
        { name: 'Plank', primaryMuscles: ['core'], equipmentRequired: ['none'], difficulty: 'beginner', hasVideo: true },
        { name: 'Bicep Curls', primaryMuscles: ['biceps'], equipmentRequired: ['dumbbells'], difficulty: 'beginner', hasVideo: true },
      ],
      cardio: [
        { name: 'Running', equipmentRequired: ['none'], difficulty: 'beginner' },
        { name: 'Cycling', equipmentRequired: ['cardio_machine'], difficulty: 'beginner' },
        { name: 'Rowing', equipmentRequired: ['cardio_machine'], difficulty: 'intermediate' },
        { name: 'HIIT', equipmentRequired: ['none'], difficulty: 'advanced' },
        { name: 'Walking', equipmentRequired: ['none'], difficulty: 'beginner' },
      ],
    };
  }

  // Calculate one-rep max estimates
  calculateOneRepMax(weightKg, reps) {
    if (reps <= 1) return weightKg;
    // Epley formula
    return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
  }

  // Get suggested weight for target reps based on 1RM
  getSuggestedWeight(oneRepMax, targetReps) {
    if (targetReps <= 1) return oneRepMax;
    // Inverse Epley
    return Math.round(oneRepMax / (1 + targetReps / 30) * 10) / 10;
  }

  // Progressive overload calculation
  calculateProgression(currentWeight, currentReps, targetReps, progressionType = 'linear') {
    const oneRepMax = this.calculateOneRepMax(currentWeight, currentReps);

    switch (progressionType) {
      case 'linear':
        // Add 2.5% for upper body, 5% for lower body
        return Math.round(oneRepMax * 1.025 * 10) / 10;
      case 'double_progression':
        // Increase reps first, then weight
        if (currentReps >= targetReps) {
          return Math.round(currentWeight * 1.05 * 10) / 10;
        }
        return currentWeight;
      default:
        return currentWeight;
    }
  }
}

export const workoutService = new WorkoutService();
export default workoutService;