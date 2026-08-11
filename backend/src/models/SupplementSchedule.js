import mongoose from 'mongoose';

const supplementScheduleSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: { type: String, required: true, trim: true },
  dosage: { type: String, required: true },
  time: String,
  timeSlot: {
    type: String,
    enum: ['morning', 'afternoon', 'evening', 'pre_workout', 'post_workout', 'bedtime'],
    default: 'morning',
  },
  category: { type: String, required: true, trim: true },
  price: { type: Number, min: 0, default: 0 },
  taken: { type: Boolean, default: false },
  rating: { type: Number, min: 0, max: 5, default: 5 },
  stockCount: { type: Number, min: 0, default: 30 },
  stockWarningThreshold: { type: Number, default: 10 },
  frequency: { type: String, default: 'Daily' },
  reminderTime: { type: String, default: '09:00' },
  image: { type: String, default: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=500' },
  description: String,
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

supplementScheduleSchema.index({ userId: 1, isActive: 1 });
supplementScheduleSchema.index({ userId: 1, timeSlot: 1 });

supplementScheduleSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

export const SupplementSchedule = mongoose.model('SupplementSchedule', supplementScheduleSchema);
export default SupplementSchedule;
