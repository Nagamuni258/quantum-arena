// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\SupplementOffer.js
import mongoose from 'mongoose';

const supplementOfferSchema = new mongoose.Schema({
  // Link to achievement that unlocked this offer
  achievementId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'UserAchievement',
    required: true,
    unique: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // Supplement details
  supplementType: {
    type: String,
    enum: ['protein', 'creatine', 'bcaa', 'pre_workout', 'omega3', 'multivitamin', 'electrolytes', 'fat_burner', 'mass_gainer', 'other'],
    required: true,
  },
  supplementName: { type: String, required: true },
  brand: String,
  // Discount details
  discountPercent: { type: Number, required: true, min: 0, max: 100 },
  freeItem: { type: String, default: null }, // e.g., "shaker bottle", "sample pack"
  minPurchaseAmount: { type: Number, default: 0, min: 0 },
  // Code generation
  codePrefix: { type: String, required: true, uppercase: true }, // e.g., "WHEY10", "SHAKER"
  discountCode: { type: String, unique: true, sparse: true }, // Generated when viewed/redeemed
  // Partner info
  partnerStore: { type: String, required: true }, // e.g., "Optimum Nutrition", "MyProtein"
  partnerProductUrl: String,
  affiliateUrl: String, // Full URL with tracking
  // Validity
  isActive: { type: Boolean, default: true },
  expiresAt: { type: Date, required: true },
  // Redemption tracking
  isRedeemed: { type: Boolean, default: false },
  redeemedAt: Date,
  redemptionCount: { type: Number, default: 0 },
  maxRedemptions: { type: Number, default: 1 },
  // Terms
  termsAndConditions: String,
  // Metadata
  metadata: mongoose.Schema.Types.Mixed,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
supplementOfferSchema.index({ userId: 1, isActive: 1, expiresAt: 1 });
supplementOfferSchema.index({ discountCode: 1 });
supplementOfferSchema.index({ achievementId: 1 });

// Virtual for achievement
supplementOfferSchema.virtual('achievement', {
  ref: 'UserAchievement',
  localField: 'achievementId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for user
supplementOfferSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for redemptions
supplementOfferSchema.virtual('redemptions', {
  ref: 'RedemptionLog',
  localField: '_id',
  foreignField: 'offerId',
});

// Pre-save to generate discount code if not exists
supplementOfferSchema.pre('save', function(next) {
  if (!this.discountCode && this.codePrefix) {
    const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.discountCode = `${this.codePrefix}${randomSuffix}`;
  }
  next();
});

// Method to check if offer is valid
supplementOfferSchema.methods.isValid = function() {
  return this.isActive &&
    !this.isRedeemed &&
    this.expiresAt > new Date() &&
    this.redemptionCount < this.maxRedemptions;
};

// Method to get time remaining
supplementOfferSchema.methods.getTimeRemaining = function() {
  const now = new Date();
  const diff = this.expiresAt - now;
  if (diff <= 0) return { expired: true, days: 0, hours: 0, minutes: 0 };

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  return { expired: false, days, hours, minutes };
};

// Method to generate affiliate URL
supplementOfferSchema.methods.generateAffiliateUrl = function(baseUrl) {
  if (this.affiliateUrl) return this.affiliateUrl;
  if (this.partnerProductUrl) {
    const url = new URL(this.partnerProductUrl);
    url.searchParams.set('ref', this.discountCode);
    url.searchParams.set('utm_source', 'fitai');
    url.searchParams.set('utm_medium', 'achievement_reward');
    url.searchParams.set('utm_campaign', this.supplementType);
    return url.toString();
  }
  return baseUrl || 'https://partner.example.com';
};

// Static method to create offer from achievement
supplementOfferSchema.statics.createFromAchievement = async function(achievement) {
  const config = achievement.metadata || {};
  const reward = config.reward || '';

  // Parse reward to determine supplement type and discount
  let supplementType = 'protein';
  let discountPercent = 10;
  let freeItem = null;
  let codePrefix = 'FITAI';

  if (reward.includes('protein')) {
    supplementType = 'protein';
    codePrefix = 'WHEY';
  } else if (reward.includes('creatine')) {
    supplementType = 'creatine';
    codePrefix = 'CREA';
  } else if (reward.includes('BCAA') || reward.includes('bcaa')) {
    supplementType = 'bcaa';
    codePrefix = 'BCAA';
  } else if (reward.includes('pre-workout') || reward.includes('pre_workout')) {
    supplementType = 'pre_workout';
    codePrefix = 'PRE';
  } else if (reward.includes('shaker')) {
    supplementType = 'other';
    freeItem = 'shaker bottle';
    codePrefix = 'SHAKER';
    discountPercent = 0;
  } else if (reward.includes('stack')) {
    supplementType = 'other';
    codePrefix = 'STACK';
    discountPercent = 25;
  }

  // Extract discount percent from reward string
  const discountMatch = reward.match(/(\d+)%\s*off/i);
  if (discountMatch) {
    discountPercent = parseInt(discountMatch[1], 10);
  }

  // Extract free item
  const freeMatch = reward.match(/free\s+([^,.]+)/i);
  if (freeMatch) {
    freeItem = freeMatch[1].trim();
  }

  // Set expiration (30 days from unlock)
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  const offer = new this({
    achievementId: achievement._id,
    userId: achievement.userId,
    supplementType,
    supplementName: config.supplementName || `${supplementType.charAt(0).toUpperCase() + supplementType.slice(1)} Supplement`,
    discountPercent,
    freeItem,
    codePrefix,
    partnerStore: config.partnerStore || 'FitAI Partners',
    expiresAt,
    metadata: { originalReward: reward },
  });

  return offer.save();
};

// Static method to expire old offers
supplementOfferSchema.statics.expireOldOffers = async function() {
  const result = await this.updateMany(
    {
      isActive: true,
      expiresAt: { $lt: new Date() },
    },
    { $set: { isActive: false } }
  );
  return result.modifiedCount;
};

export const SupplementOffer = mongoose.model('SupplementOffer', supplementOfferSchema);
export default SupplementOffer;