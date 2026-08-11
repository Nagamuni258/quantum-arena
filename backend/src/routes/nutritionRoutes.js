// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\routes\nutritionRoutes.js
import express from 'express';
import { nutritionService } from '../services/nutritionService.js';
import { authService } from '../services/authService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Log a meal
router.post('/log', async (req, res) => {
  try {
    const result = await nutritionService.logMeal(req.user.userId, req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get daily summary
router.get('/daily', async (req, res) => {
  try {
    const date = req.query.date ? new Date(req.query.date) : new Date();
    const summary = await nutritionService.getDailySummary(req.user.userId, date);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get weekly summary
router.get('/weekly', async (req, res) => {
  try {
    const weekStart = req.query.weekStart ? new Date(req.query.weekStart) : null;
    const summary = await nutritionService.getWeeklySummary(req.user.userId, weekStart);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get nutrition insights
router.get('/insights', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const insights = await nutritionService.getNutritionInsights(req.user.userId, days);
    res.json(insights);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Log water
router.post('/water', async (req, res) => {
  try {
    const { amountMl, date } = req.body;
    const log = await nutritionService.logWater(req.user.userId, amountMl, date ? new Date(date) : new Date());
    res.status(201).json(log);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get meal suggestions
router.get('/suggestions', async (req, res) => {
  try {
    const { mealType } = req.query;
    const suggestions = await nutritionService.getMealSuggestions(req.user.userId, mealType);
    res.json(suggestions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update meal log
router.put('/:logId', async (req, res) => {
  try {
    const log = await nutritionService.updateMeal(req.user.userId, req.params.logId, req.body);
    if (!log) {
      return res.status(404).json({ error: 'Meal log not found' });
    }
    res.json(log);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete meal log
router.delete('/:logId', async (req, res) => {
  try {
    const result = await nutritionService.deleteMeal(req.user.userId, req.params.logId);
    if (!result) {
      return res.status(404).json({ error: 'Meal log not found' });
    }
    res.json({ message: 'Meal deleted successfully' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;