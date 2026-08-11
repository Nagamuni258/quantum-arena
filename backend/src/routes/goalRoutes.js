import express from 'express';
import { GoalSettings } from '../models/index.js';
import { authService } from '../services/authService.js';
import { profileService } from '../services/profileService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Get user's goal settings
router.get('/', async (req, res) => {
  try {
    let goals = await GoalSettings.findOne({ userId: req.user.userId });

    if (!goals) {
      const profile = await profileService.getOrCreateProfile(req.user.userId);
      goals = await GoalSettings.createDefault(req.user.userId, profile);
    }

    res.json(goals);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create or update goals
router.post('/', async (req, res) => {
  try {
    const goals = await GoalSettings.findOneAndUpdate(
      { userId: req.user.userId },
      {
        userId: req.user.userId,
        ...req.body,
        startDate: req.body.startDate || goals?.startDate || new Date(),
        updatedAt: new Date(),
      },
      { new: true, upsert: true, runValidators: true }
    );
    res.status(201).json(goals);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update goals
router.put('/', async (req, res) => {
  try {
    const goals = await GoalSettings.findOneAndUpdate(
      { userId: req.user.userId },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!goals) {
      return res.status(404).json({ error: 'Goals not found' });
    }
    res.json(goals);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get weekly weight change recommendation
router.get('/weight-recommendation', async (req, res) => {
  try {
    const goals = await GoalSettings.findOne({ userId: req.user.userId });
    if (!goals) {
      return res.status(404).json({ error: 'Goals not set' });
    }

    const recommendedChange = GoalSettings.getRecommendedWeeklyChange(goals.goalType);
    const timeline = profileService.calculateGoalTimeline(req.user.userId, goals);

    res.json({
      recommendedWeeklyChangeKg: recommendedChange,
      timeline,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Check progress toward goals
router.get('/progress', async (req, res) => {
  try {
    const goals = await GoalSettings.findOne({ userId: req.user.userId });
    if (!goals) {
      return res.status(404).json({ error: 'Goals not set' });
    }

    const profile = await profileService.getOrCreateProfile(req.user.userId);
    const timeline = profileService.calculateGoalTimeline(req.user.userId, goals);

    res.json({
      goals,
      current: {
        weightKg: profile.weightKg,
        heightCm: profile.heightCm,
        currentBmi: profileService.calculateBMI(profile.weightKg, profile.heightCm),
      },
      timeline,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
