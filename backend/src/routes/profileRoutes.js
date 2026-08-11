// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\routes\profileRoutes.js
import express from 'express';
import { profileService } from '../services/profileService.js';
import { authService } from '../services/authService.js';

const router = express.Router();

// Apply auth middleware to all routes
router.use(authService.authMiddleware.bind(authService));

// Get current profile
router.get('/', async (req, res) => {
  try {
    const profile = await profileService.getProfileWithCalculations(req.user.userId);
    res.json(profile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update profile
router.put('/', async (req, res) => {
  try {
    const profile = await profileService.updateProfile(req.user.userId, req.body);
    res.json(profile);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get daily nutrient targets
router.get('/targets', async (req, res) => {
  try {
    const targets = await profileService.getDailyNutrientTargets(req.user.userId);
    res.json(targets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get goal plan
router.get('/goal-plan', async (req, res) => {
  try {
    const plan = await profileService.calculateGoalPlan(req.user.userId);
    res.json(plan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Calculate BMI
router.get('/bmi', async (req, res) => {
  try {
    const profile = await profileService.getOrCreateProfile(req.user.userId);
    const bmi = profileService.calculateBMI(profile.weightKg, profile.heightCm);
    const category = profileService.getBMICategory(bmi);
    const idealRange = profileService.calculateIdealWeightRange(profile.heightCm);
    res.json({ bmi, category, idealRange });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;