import express from 'express';
import { FormAnalysis } from '../models/index.js';
import { authService } from '../services/authService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Log a form analysis result
router.post('/', async (req, res) => {
  try {
    const analysis = new FormAnalysis({
      userId: req.user.userId,
      ...req.body,
      analyzedAt: req.body.analyzedAt || new Date(),
    });
    await analysis.save();
    res.status(201).json(analysis);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get form analysis history
router.get('/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 30;
    const analyses = await FormAnalysis.find({ userId: req.user.userId })
      .sort({ analyzedAt: -1 })
      .limit(limit)
      .lean();
    res.json(analyses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get form statistics for an exercise
router.get('/stats/:exerciseType', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const stats = await FormAnalysis.getExerciseTrends(
      req.user.userId,
      req.params.exerciseType,
      days
    );
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user's overall form statistics
router.get('/stats', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const stats = await FormAnalysis.getUserFormStats(req.user.userId, days);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
