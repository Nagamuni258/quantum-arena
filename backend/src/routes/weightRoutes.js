import express from 'express';
import { WeightLog } from '../models/index.js';
import { authService } from '../services/authService.js';
import { profileService } from '../services/profileService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Log a new weight entry
router.post('/', async (req, res) => {
  try {
    const weightLog = new WeightLog({
      userId: req.user.userId,
      ...req.body,
      loggedAt: req.body.loggedAt || new Date(),
    });
    await weightLog.save();

    // Update profile's current weight
    if (weightLog.weightKg) {
      await profileService.updateProfile(req.user.userId, { weightKg: weightLog.weightKg });
    }

    res.status(201).json(weightLog);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get weight trend (default 90 days)
router.get('/trend', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 90;
    const trend = await WeightLog.getWeightTrend(req.user.userId, days);
    res.json(trend);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get latest weight entry
router.get('/latest', async (req, res) => {
  try {
    const latest = await WeightLog.getLatestWeight(req.user.userId);
    res.json(latest);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get weekly averages
router.get('/weekly-averages', async (req, res) => {
  try {
    const weeks = parseInt(req.query.weeks) || 12;
    const averages = await WeightLog.getWeeklyAverages(req.user.userId, weeks);
    res.json(averages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all weight logs
router.get('/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const logs = await WeightLog.find({ userId: req.user.userId })
      .sort({ loggedAt: -1 })
      .limit(limit)
      .lean();
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a weight log
router.put('/:id', async (req, res) => {
  try {
    const log = await WeightLog.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!log) {
      return res.status(404).json({ error: 'Weight log not found' });
    }
    res.json(log);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete a weight log
router.delete('/:id', async (req, res) => {
  try {
    const log = await WeightLog.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!log) {
      return res.status(404).json({ error: 'Weight log not found' });
    }
    res.json({ message: 'Weight log deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
