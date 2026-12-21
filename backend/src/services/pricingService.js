// Server-side order pricing. Nothing money-related is taken from the request
// body: only which supplements, how many, and which coupon code.
import mongoose from 'mongoose';
import { SupplementSchedule, Coupon, Order, ActivityLog } from '../models/index.js';

// Step-count reward tiers - earn supplement offers by walking/running
export const STEP_OFFER_TIERS = [
  { minSteps: 5000, code: 'STEP5', value: 5, description: '5% off supplements - walked 5,000 steps!' },
  { minSteps: 8000, code: 'STEP10', value: 10, description: '10% off supplements - walked 8,000 steps!' },
  { minSteps: 12000, code: 'STEP15', value: 15, description: '15% off supplements - walked 12,000 steps!' },
  { minSteps: 15000, code: 'STEP20', value: 20, description: '20% off supplements - 15,000+ steps champion!' },
];

const MAX_QUANTITY = 99;
const toCents = (amount) => Math.round(amount * 100);

export const getTodaySteps = async (userId) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const activities = await ActivityLog.find({ userId, startedAt: { $gte: startOfDay } })
    .select('stepCount')
    .lean();
  return activities.reduce((sum, a) => sum + (a.stepCount || 0), 0);
};

const priceItems = async (userId, cartItems) => {
  if (!Array.isArray(cartItems) || cartItems.length === 0) throw new Error('Your cart is empty');

  return Promise.all(
    cartItems.map(async (item) => {
      const id = String(item?.supplement?._id || item?.supplement?.id || '');
      const supplement = mongoose.isValidObjectId(id)
        ? await SupplementSchedule.findOne({ _id: id, userId, isActive: true }).lean()
        : null;
      if (!supplement) throw new Error('An item in your cart is no longer available');
      if (!(supplement.price > 0)) throw new Error(`${supplement.name} has no price and cannot be ordered`);

      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
        throw new Error(`Quantity must be a whole number from 1 to ${MAX_QUANTITY}`);
      }

      return {
        supplement: supplement._id,
        name: supplement.name,
        dosage: supplement.dosage,
        price: supplement.price,
        quantity,
      };
    })
  );
};

const priceDiscount = async (userId, couponCode, subtotalCents) => {
  if (!couponCode) return { discountCents: 0 };
  const code = String(couponCode).trim().toUpperCase();

  const tier = STEP_OFFER_TIERS.find((t) => t.code === code);
  if (tier) {
    if ((await getTodaySteps(userId)) < tier.minSteps) {
      throw new Error(`${code} needs ${tier.minSteps} recorded steps today`);
    }
    return { code, discountCents: Math.round((subtotalCents * tier.value) / 100) };
  }

  const matches = await Coupon.find({ code, isActive: true, userId: { $in: [userId, null] } });
  const coupon = matches.find((c) => c.isValid());
  if (!coupon) throw new Error('Invalid or expired promo code');
  if (subtotalCents < toCents(coupon.minPurchase)) {
    throw new Error(`Minimum order of $${coupon.minPurchase.toFixed(2)} required for ${code}`);
  }
  if (coupon.isFirstOrderOnly && (await Order.exists({ userId }))) {
    throw new Error(`${code} is for first orders only`);
  }

  const raw =
    coupon.type === 'percentage' ? Math.round((subtotalCents * coupon.value) / 100) : toCents(coupon.value);
  return { code, couponId: coupon._id, discountCents: Math.min(subtotalCents, raw) };
};

export const priceOrder = async (userId, { cartItems, couponCode }) => {
  const items = await priceItems(userId, cartItems);
  const subtotalCents = items.reduce((sum, i) => sum + toCents(i.price) * i.quantity, 0);
  const { code, couponId, discountCents } = await priceDiscount(userId, couponCode, subtotalCents);

  return {
    items,
    couponCode: code || null,
    couponId,
    subtotal: subtotalCents / 100,
    discount: discountCents / 100,
    total: (subtotalCents - discountCents) / 100,
  };
};
