// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\RedemptionLog.js
import mongoose from 'mongoose';

const redemptionLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  offerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SupplementOffer',
    required: true,
  },
  discountCodeUsed: { type: String, required: true },
  partnerStore: { type: String, required: true },
  // Purchase details
  purchaseAmount: Number,
  purchaseCurrency: { type: String, default: 'USD' },
  itemsPurchased: [{
    name: String,
    quantity: Number,
    price: Number,
  }],
  // Verification
  isVerified: { type: Boolean, default: false },
  verifiedAt: Date,
  verificationMethod: {
    type: String,
    enum: ['webhook', 'manual', 'api', 'receipt_upload'],
    default: 'manual',
  },
  verificationData: mongoose.Schema.Types.Mixed, // Store webhook payload, receipt info, etc.
  // Affiliate tracking
  affiliateClickId: String,
  affiliateCommission: Number,
  // Status
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'refunded'],
    default: 'pending',
  },
  // Timing
  clickedAt: Date,
  purchasedAt: Date,
  // Notes
  notes: String,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
redemptionLogSchema.index({ userId: 1, createdAt: -1 });
redemptionLogSchema.index({ offerId: 1 });
redemptionLogSchema.index({ discountCodeUsed: 1 });
redemptionLogSchema.index({ status: 1 });

// Virtual for user
redemptionLogSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for offer
redemptionLogSchema.virtual('offer', {
  ref: 'SupplementOffer',
  localField: 'offerId',
  foreignField: '_id',
  justOne: true,
});

// Method to mark as verified
redemptionLogSchema.methods.markVerified = function(method = 'manual', data = {}) {
  this.isVerified = true;
  this.verifiedAt = new Date();
  this.verificationMethod = method;
  this.verificationData = data;
  this.status = 'confirmed';
  return this.save();
};

// Static method to get user's redemption history
redemptionLogSchema.statics.getUserHistory = async function(userId, options = {}) {
  const { limit = 20, skip = 0, status } = options;
  const query = { userId };
  if (status) query.status = status;

  return this.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('offerId', 'supplementName discountPercent discountCode partnerStore')
    .lean();
};

// Static method to get redemption stats for user
redemptionLogSchema.statics.getUserStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalSavings: { $sum: '$purchaseAmount' },
      },
    },
  ]);

  const result = {
    total: 0,
    confirmed: 0,
    pending: 0,
    cancelled: 0,
    totalSavings: 0,
  };

  stats.forEach(s => {
    result[s._id] = s.count;
    result.total += s.count;
    result.totalSavings += s.totalSavings || 0;
  });

  return result;
};

export const RedemptionLog = mongoose.model('RedemptionLog', redemptionLogSchema);
export default RedemptionLog;