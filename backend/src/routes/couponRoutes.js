import express from 'express';
import { Coupon, Order, ActivityLog } from '../models/index.js';
import { authService } from '../services/authService.js';

const router = express.Router();

// Step-count reward tiers - earn supplement offers by walking/running
const STEP_OFFER_TIERS = [
  { minSteps: 5000, code: 'STEP5', value: 5, description: '5% off supplements - walked 5,000 steps!' },
  { minSteps: 8000, code: 'STEP10', value: 10, description: '10% off supplements - walked 8,000 steps!' },
  { minSteps: 12000, code: 'STEP15', value: 15, description: '15% off supplements - walked 12,000 steps!' },
  { minSteps: 15000, code: 'STEP20', value: 20, description: '20% off supplements - 15,000+ steps champion!' },
];

// Validate coupon - does not require auth (users may apply coupons as guests)
router.post('/validate', async (req, res) => {
  try {
    const { code, cartSubtotal = 0 } = req.body;

    if (!code) {
      return res.status(400).json({ valid: false, message: 'Coupon code is required' });
    }

    const cleanCode = code.trim().toUpperCase();
    const userId = req.user?.userId;

    let query = { code: cleanCode, isActive: true, expiresAt: { $gt: new Date() } };
    if (userId) query.userId = userId;

    const coupon = await Coupon.findOne(query);

    if (!coupon) {
      // Try without userId (system-wide coupons)
      const systemCoupon = await Coupon.findOne({
        code: cleanCode,
        isActive: true,
        userId: null,
        expiresAt: { $gt: new Date() },
      });

      if (!systemCoupon) {
        return res.status(404).json({ valid: false, message: 'Invalid promo code' });
      }

      // Check min purchase
      if (cartSubtotal < systemCoupon.minPurchase) {
        return res.status(400).json({
          valid: false,
          message: `Minimum order value of $${systemCoupon.minPurchase.toFixed(2)} required for code ${systemCoupon.code}`,
        });
      }

      // Check usage limit
      if (systemCoupon.usageLimit !== null && systemCoupon.usedCount >= systemCoupon.usageLimit) {
        return res.status(400).json({ valid: false, message: 'Coupon usage limit reached' });
      }

      let discountAmount = 0;
      if (systemCoupon.type === 'percentage') {
        discountAmount = parseFloat(((cartSubtotal * systemCoupon.value) / 100).toFixed(2));
      } else if (systemCoupon.type === 'fixed') {
        discountAmount = Math.min(cartSubtotal, systemCoupon.value);
      }

      return res.json({
        valid: true,
        code: systemCoupon.code,
        type: systemCoupon.type,
        value: systemCoupon.value,
        discountAmount,
        description: systemCoupon.description,
        minPurchase: systemCoupon.minPurchase,
      });
    }

    // Check min purchase
    if (cartSubtotal < coupon.minPurchase) {
      return res.status(400).json({
        valid: false,
        message: `Minimum order value of $${coupon.minPurchase.toFixed(2)} required for code ${coupon.code}`,
      });
    }

    // Check usage limit
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ valid: false, message: 'Coupon usage limit reached' });
    }

    let discountAmount = 0;
    if (coupon.type === 'percentage') {
      discountAmount = parseFloat(((cartSubtotal * coupon.value) / 100).toFixed(2));
    } else if (coupon.type === 'fixed') {
      discountAmount = Math.min(cartSubtotal, coupon.value);
    }

    res.json({
      valid: true,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discountAmount,
      description: coupon.description,
      minPurchase: coupon.minPurchase,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user's available coupons - requires auth
router.use(authService.authMiddleware.bind(authService));

// GET /api/coupons/step-offers?steps=N - Earned offers based on step count
// If steps param missing, falls back to summing today's ActivityLog steps
router.get('/step-offers', async (req, res) => {
  try {
    let steps = parseInt(req.query.steps);
    if (Number.isNaN(steps) || steps < 0) {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const todayActivities = await ActivityLog.find({
        userId: req.user.userId,
        startedAt: { $gte: startOfDay },
      }).select('stepCount').lean();
      steps = todayActivities.reduce((sum, a) => sum + (a.stepCount || 0), 0);
    }

    const tiers = STEP_OFFER_TIERS.map((tier) => {
      const cartSubtotal = parseFloat(req.query.subtotal) || 0;
      return {
        code: tier.code,
        type: 'percentage',
        value: tier.value,
        minPurchase: 0,
        discountAmount: parseFloat(((cartSubtotal * tier.value) / 100).toFixed(2)),
        description: tier.description,
        earned: steps >= tier.minSteps,
        requiredSteps: tier.minSteps,
        stepsRemaining: Math.max(0, tier.minSteps - steps),
      };
    });

    const earnedTiers = tiers.filter((t) => t.earned);
    const bestOffer = earnedTiers.length > 0 ? earnedTiers[earnedTiers.length - 1] : null;
    const nextTier = tiers.find((t) => !t.earned) || null;

    res.json({
      success: true,
      steps,
      tiers,
      bestOffer,
      nextTier,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/coupons/active - List available promo codes for user
router.get('/active', async (req, res) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      userId: req.user.userId,
      isActive: true,
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: now } },
      ],
    }).select('-userId -createdAt -updatedAt');

    // Also get system-wide coupons
    const systemCoupons = await Coupon.find({
      userId: null,
      isActive: true,
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: now } },
      ],
    }).select('-userId -createdAt -updatedAt');

    res.json({ success: true, coupons: [...coupons, ...systemCoupons] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/coupons - List user's personal coupons (with details)
router.get('/', async (req, res) => {
  try {
    const coupons = await Coupon.find({
      $or: [
        { userId: req.user.userId },
        { userId: null, isActive: true, expiresAt: { $gt: new Date() } },
      ],
    }).sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/checkout/order - Process supplement order (requires auth)
router.post('/order', async (req, res) => {
  try {
    const { cartItems, subtotal, discount, total, paymentMethod, couponCode } = req.body;

    // Map frontend cart shape { supplement: {...}, quantity } to Order item schema
    const isValidObjectId = (v) => typeof v === 'string' && /^[0-9a-fA-F]{24}$/.test(v);
    const mappedItems = (cartItems || []).map((item) => ({
      supplement: isValidObjectId(String(item.supplement?.id))
        ? item.supplement.id
        : new (Order.base.Types.ObjectId)(),
      name: item.supplement?.name || 'Supplement',
      dosage: item.supplement?.dosage || undefined,
      price: Number(item.supplement?.price) || 0,
      quantity: Math.max(1, parseInt(item.quantity) || 1),
    }));

    // Create the order
    const orderNumber = `FITAI-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const order = new Order({
      userId: req.user.userId,
      orderNumber,
      cartItems: mappedItems,
      subtotal: subtotal || 0,
      discount: discount || 0,
      couponCodeApplied: couponCode || null,
      total: total || 0,
      paymentMethod: paymentMethod || 'card',
      paymentStatus: total === 0 ? 'paid' : 'pending',
      status: 'confirmed',
    });

    await order.save();

    // Increment coupon usage count if applied
    if (couponCode) {
      const cleanCode = couponCode.trim().toUpperCase();
      await Coupon.findOneAndUpdate(
        { code: cleanCode, $or: [{ userId: req.user.userId }, { userId: null }] },
        { $inc: { usedCount: 1 } }
      );
    }

    const populated = await Order.findById(order._id)
      .populate('cartItems.supplement', 'name image category')
      .lean();

    res.status(201).json({ success: true, order: populated });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
