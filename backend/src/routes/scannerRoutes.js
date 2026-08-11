import express from 'express';
import { authService } from '../services/authService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Analyze food image and return nutrition info
router.post('/analyze', async (req, res) => {
  try {
    const { foodItems } = req.body;

    if (!foodItems || !Array.isArray(foodItems) || foodItems.length === 0) {
      return res.status(400).json({ error: 'foodItems array is required' });
    }

    // Aggregate nutrition from detected food items
    const nutritionTotals = {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
      cholesterol: 0,
      calcium: 0,
      iron: 0,
      potassium: 0,
      magnesium: 0,
      zinc: 0,
      vitaminA: 0,
      vitaminB: 0,
      vitaminC: 0,
      vitaminD: 0,
      vitaminE: 0,
      vitaminK: 0,
      omega3: 0,
      omega6: 0,
      water: 0,
      netCarbs: 0,
      saturatedFat: 0,
      unsaturatedFat: 0,
      transFat: 0,
      glycemicIndex: 0,
      glycemicLoad: 0,
    };

    foodItems.forEach(item => {
      if (item.nutrition) {
        Object.keys(item.nutrition).forEach(key => {
      if (key in nutritionTotals) {
        nutritionTotals[key] = (nutritionTotals[key] || 0) + (item.nutrition[key] || 0);
      }
        });
      }
    });

    // Calculate health score (simple heuristic)
    const healthScore = Math.max(0, Math.min(100, 100 - (nutritionTotals.calories / 50) - (nutritionTotals.sodium / 50)));

    const analysisResult = {
      foodItems,
      nutritionTotals,
      healthScore: Math.round(healthScore),
      aiHealthAnalysis: `Detected ${foodItems.length} food item(s). Health score: ${Math.round(healthScore)}/100.`,
      fitnessRecommendations: healthScore > 70 ? ['Maintenance', 'Muscle Gain'] : ['Weight Loss', 'Heart Health'],
      timestamp: new Date().toISOString(),
    };

    res.json(analysisResult);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
