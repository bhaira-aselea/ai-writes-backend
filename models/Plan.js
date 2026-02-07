import mongoose from 'mongoose';

const PlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Plan name is required'],
      trim: true,
    },
    tokenLimit: {
      type: Number,
      required: [true, 'Token limit is required'],
      min: [0, 'Token limit cannot be negative'],
    },
    priceINR: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    priceUSD: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    currencyVisibility: {
      type: String,
      enum: ['INR', 'USD', 'BOTH'],
      default: 'BOTH',
    },
    features: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      default: '',
    },
    recommended: {
      type: Boolean,
      default: false,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'plans',
  }
);

export const Plan = mongoose.model('Plan', PlanSchema);
