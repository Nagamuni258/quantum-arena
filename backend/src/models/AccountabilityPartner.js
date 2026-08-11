// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\AccountabilityPartner.js
import mongoose from 'mongoose';

const accountabilityPartnerSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  partnerUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // Relationship
  relationshipType: {
    type: String,
    enum: ['friend', 'trainer', 'coach', 'partner', 'family', 'workout_buddy', 'other'],
    default: 'friend',
  },
  // Status
  status: {
    type: String,
    enum: ['pending', 'active', 'paused', 'declined', 'removed'],
    default: 'pending',
  },
  // Permissions - what partner can see/do
  permissions: {
    viewWorkouts: { type: Boolean, default: true },
    viewNutrition: { type: Boolean, default: false },
    viewWeight: { type: Boolean, default: false },
    viewProgressPhotos: { type: Boolean, default: false },
    approveCheatMeals: { type: Boolean, default: true },
    sendMotivation: { type: Boolean, default: true },
    viewAchievements: { type: Boolean, default: true },
  },
  // Invitation
  invitedAt: { type: Date, default: Date.now },
  acceptedAt: Date,
  // Interaction tracking
  lastInteractionAt: Date,
  cheatMealsApproved: { type: Number, default: 0 },
  cheatMealsRejected: { type: Number, default: 0 },
  motivationMessagesSent: { type: Number, default: 0 },
  // Notes
  notes: String, // Private notes from user about partner
  // Settings
  notifyOnWorkout: { type: Boolean, default: true },
  notifyOnCheatMeal: { type: Boolean, default: true },
  notifyOnAchievement: { type: Boolean, default: true },
  notifyOnMilestone: { type: Boolean, default: true },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
accountabilityPartnerSchema.index({ userId: 1, partnerUserId: 1 }, { unique: true });
accountabilityPartnerSchema.index({ partnerUserId: 1, status: 1 });
accountabilityPartnerSchema.index({ userId: 1, status: 1 });

// Virtual for user
accountabilityPartnerSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for partner user
accountabilityPartnerSchema.virtual('partner', {
  ref: 'User',
  localField: 'partnerUserId',
  foreignField: '_id',
  justOne: true,
});

// Method to accept invitation
accountabilityPartnerSchema.methods.accept = function() {
  this.status = 'active';
  this.acceptedAt = new Date();
  return this.save();
};

// Method to decline invitation
accountabilityPartnerSchema.methods.decline = function() {
  this.status = 'declined';
  return this.save();
};

// Method to remove partner
accountabilityPartnerSchema.methods.remove = function() {
  this.status = 'removed';
  return this.save();
};

// Method to pause partnership
accountabilityPartnerSchema.methods.pause = function() {
  this.status = 'paused';
  return this.save();
};

// Method to resume partnership
accountabilityPartnerSchema.methods.resume = function() {
  this.status = 'active';
  return this.save();
};

// Method to record cheat meal approval
accountabilityPartnerSchema.methods.recordCheatMealApproval = function(approved) {
  this.lastInteractionAt = new Date();
  if (approved) {
    this.cheatMealsApproved += 1;
  } else {
    this.cheatMealsRejected += 1;
  }
  return this.save();
};

// Method to record motivation message
accountabilityPartnerSchema.methods.recordMotivationMessage = function() {
  this.lastInteractionAt = new Date();
  this.motivationMessagesSent += 1;
  return this.save();
};

// Static method to get active partners for user
accountabilityPartnerSchema.statics.getActivePartners = async function(userId) {
  return this.find({ userId, status: 'active' })
    .populate('partner', 'name email avatar')
    .lean();
};

// Static method to get pending invitations for user
accountabilityPartnerSchema.statics.getPendingInvitations = async function(userId) {
  return this.find({ partnerUserId: userId, status: 'pending' })
    .populate('userId', 'name email avatar')
    .lean();
};

// Static method to get sent invitations
accountabilityPartnerSchema.statics.getSentInvitations = async function(userId) {
  return this.find({ userId, status: 'pending' })
    .populate('partnerUserId', 'name email avatar')
    .lean();
};

// Static method to check if users are partners
accountabilityPartnerSchema.statics.arePartners = async function(userId1, userId2) {
  const partnership = await this.findOne({
    $or: [
      { userId: userId1, partnerUserId: userId2, status: 'active' },
      { userId: userId2, partnerUserId: userId1, status: 'active' },
    ],
  });
  return !!partnership;
};

// Static method to get partnership stats
accountabilityPartnerSchema.statics.getPartnershipStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]);

  const result = { active: 0, pending: 0, paused: 0, total: 0 };
  stats.forEach(s => {
    result[s._id] = s.count;
    result.total += s.count;
  });

  return result;
};

export const AccountabilityPartner = mongoose.model('AccountabilityPartner', accountabilityPartnerSchema);
export default AccountabilityPartner;