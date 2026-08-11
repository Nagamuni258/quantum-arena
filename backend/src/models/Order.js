import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  supplement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SupplementSchedule',
    required: true,
  },
  name: { type: String, required: true },
  dosage: String,
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1, default: 1 },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  orderNumber: { type: String, required: true, unique: true, trim: true },
  cartItems: [orderItemSchema],
  subtotal: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  tax: { type: Number, default: 0, min: 0 },
  shipping: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 },
  couponCodeApplied: String,
  paymentMethod: {
    type: String,
    enum: ['card', 'apple', 'google', 'paypal'],
    default: 'card',
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
    default: 'confirmed',
  },
  shippingAddress: mongoose.Schema.Types.Mixed,
  notes: String,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 });

orderSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

orderSchema.pre('save', function (next) {
  if (!this.orderNumber) {
    this.orderNumber = `ORD-${Date.now().toString().slice(-8)}`;
  }
  next();
});

export const Order = mongoose.model('Order', orderSchema);
export default Order;
