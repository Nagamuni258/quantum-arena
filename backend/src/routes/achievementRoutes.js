import express from 'express';
import mongoose from 'mongoose';
import { UserAchievement, SupplementOffer, RedemptionLog } from '../models/index.js';
import { authService } from '../services/authService.js';

const router = express.Router();

router.use(authService.authMiddleware.bind(authService));

// Get all achievements with progress
router.get('/', async (req, res) => {
  try {
    let userAchievements = await UserAchievement.find({ userId: req.user.userId })
      .lean();

    if (userAchievements.length === 0) {
      // Initialize for user if not exists
      await UserAchievement.initializeForUser(req.user.userId);
      userAchievements = await UserAchievement.find({ userId: req.user.userId })
        .populate('offerId')
        .lean();
    } else {
      userAchievements = await UserAchievement.find({ userId: req.user.userId })
        .populate('offerId')
        .lean();
    }

    const formatted = userAchievements.map(ua => {
      const config = ua.metadata || {};
      return {
        id: ua._id,
        key: ua.achievementKey,
        title: config.title || ua.achievementKey,
        description: config.description || '',
        icon: config.icon || 'award',
        unlocked: ua.isUnlocked,
        progress: ua.currentProgress || 0,
        maxProgress: ua.thresholdValue || 1,
        rewardPoints: ua.rewardPoints || 0,
        reward: config.reward || '',
        unlockedAt: ua.unlockedAt,
        rewardClaimed: ua.rewardClaimed,
        rewardDetails: ua.rewardDetails,
        supplementOffer: ua.offerId || null,
      };
    });

    res.json({ achievements: formatted });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Claim achievement reward
router.post('/claim/:key', async (req, res) => {
  try {
    const ua = await UserAchievement.findOneAndUpdate(
      { userId: req.user.userId, key: req.params.key, isUnlocked: true, rewardClaimed: false },
      { rewardClaimed: true, claimedAt: new Date() },
      { new: true }
    );

    if (!ua) {
      return res.status(404).json({ error: 'Achievement not found or already claimed' });
    }

    // Log redemption
    await RedemptionLog.create({
      userId: req.user.userId,
      achievementKey: ua.key,
      rewardType: ua.rewardType,
      rewardDetails: ua.rewardDetails,
      pointsCost: ua.rewardPoints,
    });

    res.json({ success: true, message: 'Reward claimed successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user's achievement stats
router.get('/stats', async (req, res) => {
  try {
    const stats = await UserAchievement.getStats(req.user.userId);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get available supplement offers from achievements
router.get('/offers', async (req, res) => {
  try {
    const offers = await SupplementOffer.find({
      userId: req.user.userId,
      redeemed: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    res.json({ offers });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get redemption history
router.get('/redemptions', async (req, res) => {
  try {
    const history = await RedemptionLog.getUserHistory(req.user.userId);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
