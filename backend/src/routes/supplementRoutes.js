import express from 'express';
import mongoose from 'mongoose';
import { SupplementSchedule, Order } from '../models/index.js';
import { authService } from '../services/authService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// GET /api/supplements/schedule - Get all supplement schedule items for user
router.get('/schedule', async (req, res) => {
  try {
    const supplements = await SupplementSchedule.find({
      userId: req.user.userId,
      isActive: true,
    }).sort({ createdAt: -1 }).lean();

    const stats = {
      total: supplements.length,
      completed: supplements.filter(s => s.taken).length,
      lowStock: supplements.filter(s => (s.stockCount || 0) <= (s.stockWarningThreshold || 10)).length,
    };

    res.json({ success: true, data: supplements, stats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/supplements/schedule - Add new supplement to schedule
router.post('/schedule', async (req, res) => {
  try {
    const supplement = new SupplementSchedule({
      userId: req.user.userId,
      ...req.body,
    });
    await supplement.save();
    res.status(201).json({ success: true, data: supplement });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PATCH /api/supplements/schedule/:id/toggle - Toggle taken status
router.patch('/schedule/:id/toggle', async (req, res) => {
  try {
    const item = await SupplementSchedule.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!item) {
      return res.status(404).json({ error: 'Supplement not found' });
    }

    item.taken = !item.taken;
    if (item.taken && (item.stockCount || 0) > 0) {
      item.stockCount = Math.max(0, (item.stockCount || 0) - 1);
    }

    await item.save();
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/supplements/schedule/batch-take - Mark batch items taken
router.post('/schedule/batch-take', async (req, res) => {
  try {
    const { timeSlot } = req.body;
    const filter = { userId: req.user.userId, isActive: true };
    if (timeSlot) {
      filter.timeSlot = timeSlot;
    }

    const result = await SupplementSchedule.updateMany(
      filter,
      [{
        $set: {
          taken: true,
          stockCount: {
            $cond: {
              if: { $and: [{ $not: ['$taken'] }, { $gt: ['$stockCount', 0] }] },
              then: { $subtract: ['$stockCount', 1] },
              else: '$stockCount',
            },
          },
        },
      }]
    );

    const updated = await SupplementSchedule.find(filter).lean();
    res.json({ success: true, data: updated, modifiedCount: result.modifiedCount });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/supplements/schedule/:id - Update supplement schedule item
router.put('/schedule/:id', async (req, res) => {
  try {
    const item = await SupplementSchedule.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!item) {
      return res.status(404).json({ error: 'Supplement not found' });
    }
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/supplements/schedule/:id - Remove item
router.delete('/schedule/:id', async (req, res) => {
  try {
    const item = await SupplementSchedule.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!item) {
      return res.status(404).json({ error: 'Supplement not found' });
    }
    res.json({ success: true, message: 'Supplement removed from schedule' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Order routes

// GET /api/supplements/orders - Get user's order history
router.get('/orders', async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.userId })
      .populate('cartItems.supplement', 'name image category')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/supplements/orders/:id - Get single order
router.get('/orders/:id', async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, userId: req.user.userId })
      .populate('cartItems.supplement', 'name image category')
      .lean();
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
