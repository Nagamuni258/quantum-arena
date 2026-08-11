// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\PantryItem.js
import mongoose from 'mongoose';

const pantryItemSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  ingredientName: { type: String, required: true, trim: true, lowercase: true },
  quantity: { type: Number, required: true, min: 0 },
  unit: {
    type: String,
    required: true,
    enum: ['g', 'kg', 'ml', 'l', 'oz', 'lb', 'cup', 'tbsp', 'tsp', 'piece', 'clove', 'slice', 'pinch', 'bunch', 'can', 'jar', 'pack'],
  },
  // Categorization
  category: {
    type: String,
    enum: ['protein', 'vegetable', 'fruit', 'grain', 'dairy', 'fat', 'spice', 'condiment', 'canned', 'frozen', 'other'],
    default: 'other',
  },
  // Storage info
  storageLocation: {
    type: String,
    enum: ['pantry', 'fridge', 'freezer', 'counter'],
    default: 'pantry',
  },
  // Expiry
  expiryDate: Date,
  // Purchase info
  purchasedAt: Date,
  price: Number,
  // Metadata
  notes: String,
  // For recipe matching
  aliases: [String], // Alternative names for matching
  isStaple: { type: Boolean, default: false }, // Always keep in stock
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
pantryItemSchema.index({ userId: 1, ingredientName: 1 });
pantryItemSchema.index({ userId: 1, category: 1 });
pantryItemSchema.index({ userId: 1, expiryDate: 1 });

// Virtual for user
pantryItemSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Method to check if expired
pantryItemSchema.methods.isExpired = function() {
  return this.expiryDate && this.expiryDate < new Date();
};

// Method to check if expiring soon (within 3 days)
pantryItemSchema.methods.isExpiringSoon = function(days = 3) {
  if (!this.expiryDate) return false;
  const soon = new Date();
  soon.setDate(soon.getDate() + days);
  return this.expiryDate <= soon;
};

// Method to get quantity in grams (for recipe matching)
pantryItemSchema.methods.getQuantityInGrams = function() {
  const conversions = {
    g: 1,
    kg: 1000,
    ml: 1, // approximate for water-based
    l: 1000,
    oz: 28.35,
    lb: 453.59,
    cup: 240, // approximate
    tbsp: 15,
    tsp: 5,
    piece: 100, // very approximate
    clove: 5,
    slice: 30,
    pinch: 0.5,
    bunch: 100,
    can: 400,
    jar: 300,
    pack: 200,
  };
  return this.quantity * (conversions[this.unit] || 1);
};

// Static method to get user's pantry for recipe matching
pantryItemSchema.statics.getPantryForMatching = async function(userId) {
  const items = await this.find({ userId }).lean();

  return items.map(item => ({
    ingredientName: item.ingredientName,
    quantity: item.getQuantityInGrams(),
    unit: 'g',
    category: item.category,
    aliases: item.aliases || [],
  }));
};

// Static method to find expiring items
pantryItemSchema.statics.findExpiring = async function(userId, days = 3) {
  const soon = new Date();
  soon.setDate(soon.getDate() + days);

  return this.find({
    userId,
    expiryDate: { $exists: true, $ne: null, $lte: soon, $gte: new Date() },
  }).sort({ expiryDate: 1 }).lean();
};

// Static method to get pantry stats
pantryItemSchema.statics.getPantryStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        totalQuantity: { $sum: '$quantity' },
        expiring: { $sum: { $cond: [{ $lt: ['$expiryDate', new Date()] }, 1, 0] } },
      },
    },
  ]);

  return stats;
};

export const PantryItem = mongoose.model('PantryItem', pantryItemSchema);
export default PantryItem;