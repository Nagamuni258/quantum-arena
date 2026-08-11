import express from 'express';
import { Recipe } from '../models/index.js';
import { authService } from '../services/authService.js';
import { nutritionService } from '../services/nutritionService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Get all recipes (public)
router.get('/', async (req, res) => {
  try {
    const filters = {};
    const { category, search, maxCalories, isPublic, limit = 20 } = req.query;

    if (category) filters.category = category;
    if (isPublic === 'true') filters.isPublic = true;
    if (maxCalories) filters.calories = { $lte: parseInt(maxCalories) };

    let query = Recipe.find(filters).limit(parseInt(limit) || 20);

    if (search) {
      query = query.or([
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ]);
    }

    const recipes = await query.lean();
    res.json(recipes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get a single recipe
router.get('/:id', async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id).lean();
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Search recipes by available pantry ingredients
router.get('/search/pantry', async (req, res) => {
  try {
    const { filters } = req.query;
    const result = await nutritionService.getMealSuggestions(
      req.user.userId,
      req.query.mealType
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new recipe
router.post('/', async (req, res) => {
  try {
    const recipe = new Recipe({
      ...req.body,
      createdBy: req.user.userId,
      isPublic: req.body.isPublic || false,
    });
    await recipe.save();
    res.status(201).json(recipe);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update a recipe
router.put('/:id', async (req, res) => {
  try {
    const recipe = await Recipe.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.userId },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found or not authorized' });
    }
    res.json(recipe);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete a recipe
router.delete('/:id', async (req, res) => {
  try {
    const recipe = await Recipe.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user.userId,
    });
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found or not authorized' });
    }
    res.json({ message: 'Recipe deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
