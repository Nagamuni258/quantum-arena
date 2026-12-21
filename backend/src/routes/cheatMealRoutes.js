// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\routes\cheatMealRoutes.js
import express from 'express';
import { cheatMealService } from '../services/cheatMealService.js';
import { authService } from '../services/authService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Log cheat meal
router.post('/log', async (req, res) => {
  try {
    const result = await cheatMealService.logCheatMeal(req.user.userId, req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get cheat meal history
router.get('/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const meals = await cheatMealService.getCheatMealHistory(req.user.userId, limit);
    res.json(meals);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get cheat meal analysis
router.get('/analysis', async (req, res) => {
  try {
    const analysis = await cheatMealService.getCheatMealAnalysis(req.user.userId);
    res.json(analysis);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get cheat meal recovery plan
router.get('/recovery', async (req, res) => {
  try {
    const recovery = await cheatMealService.getRecoveryPlan(req.user.userId);
    res.json(recovery);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Check if cheat meal is allowed today
router.get('/allowed', async (req, res) => {
  try {
    const allowed = await cheatMealService.isCheatMealAllowed(req.user.userId);
    res.json(allowed);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Approve cheat meal as eaten ("I ate it") - recalculates daily protein/calorie totals
router.post('/:mealId/approve', async (req, res) => {
  try {
    const result = await cheatMealService.approveCheatMealAsEaten(
      req.user.userId,
      req.params.mealId,
      req.body?.reflection || null
    );
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Reject cheat meal as skipped ("Didn't eat it") - excluded from all totals
router.post('/:mealId/reject', async (req, res) => {
  try {
    const result = await cheatMealService.rejectCheatMeal(
      req.user.userId,
      req.params.mealId,
      req.body?.notes || ''
    );
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete cheat meal
router.delete('/:mealId', async (req, res) => {
  try {
    const result = await cheatMealService.deleteCheatMeal(req.user.userId, req.params.mealId);
    if (!result) {
      return res.status(404).json({ error: 'Cheat meal not found' });
    }
    res.json({ message: 'Cheat meal deleted successfully' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;