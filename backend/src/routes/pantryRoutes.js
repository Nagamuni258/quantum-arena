import express from 'express';
import { PantryItem, Recipe } from '../models/index.js';
import { authService } from '../services/authService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Get all pantry items
router.get('/', async (req, res) => {
  try {
    const items = await PantryItem.find({ userId: req.user.userId })
      .sort({ addedAt: -1 })
      .lean();
    res.json({ items });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get pantry stats
router.get('/stats', async (req, res) => {
  try {
    const stats = await PantryItem.getPantryStats(req.user.userId);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get expiring items
router.get('/expiring', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 3;
    const items = await PantryItem.findExpiring(req.user.userId, days);
    res.json({ items });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get recipes that can be made with current pantry
router.get('/match-recipes', async (req, res) => {
  try {
    const pantry = await PantryItem.getPantryForMatching(req.user.userId);
    const filters = req.query;
    const recipes = await Recipe.findByPantry(pantry, filters);
    res.json({ recipes });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add a new pantry item
router.post('/', async (req, res) => {
  try {
    const item = new PantryItem({
      userId: req.user.userId,
      ...req.body,
      addedAt: req.body.addedAt || new Date(),
    });
    await item.save();
    res.status(201).json(item);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update a pantry item
router.put('/:id', async (req, res) => {
  try {
    const item = await PantryItem.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!item) {
      return res.status(404).json({ error: 'Pantry item not found' });
    }
    res.json(item);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete a pantry item
router.delete('/:id', async (req, res) => {
  try {
    const item = await PantryItem.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!item) {
      return res.status(404).json({ error: 'Pantry item not found' });
    }
    res.json({ message: 'Pantry item deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
