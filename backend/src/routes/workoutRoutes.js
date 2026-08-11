// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\routes\workoutRoutes.js
import express from 'express';
import { workoutService } from '../services/workoutService.js';
import { authService } from '../services/authService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Log workout
router.post('/log', async (req, res) => {
  try {
    const result = await workoutService.logWorkout(req.user.userId, req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get workout history
router.get('/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const workouts = await workoutService.getWorkoutHistory(req.user.userId, limit);
    res.json(workouts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get today's workout
router.get('/today', async (req, res) => {
  try {
    const workout = await workoutService.getTodayWorkout(req.user.userId);
    res.json(workout);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get workout stats
router.get('/stats', async (req, res) => {
  try {
    const stats = await workoutService.getWorkoutStats(req.user.userId);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get today's activity (steps, distance, calories)
router.get('/activity/today', async (req, res) => {
  try {
    const activity = await workoutService.getTodayActivity(req.user.userId);
    res.json(activity);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate workout plan
router.post('/generate-plan', async (req, res) => {
  try {
    const plan = await workoutService.generateWorkoutPlan(req.user.userId, req.body);
    res.status(201).json(plan);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get current workout plan
router.get('/plan', async (req, res) => {
  try {
    const plan = await workoutService.getCurrentPlan(req.user.userId);
    res.json(plan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update exercise log
router.put('/exercise/:exerciseLogId', async (req, res) => {
  try {
    const result = await workoutService.updateExerciseLog(
      req.user.userId,
      req.params.exerciseLogId,
      req.body
    );
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Complete workout
router.post('/:workoutLogId/complete', async (req, res) => {
  try {
    const result = await workoutService.completeWorkout(req.user.userId, req.params.workoutLogId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get exercise library
router.get('/exercises', async (req, res) => {
  try {
    const { category, muscle, equipment } = req.query;
    const exercises = await workoutService.getExerciseLibrary({ category, muscle, equipment });
    res.json(exercises);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;