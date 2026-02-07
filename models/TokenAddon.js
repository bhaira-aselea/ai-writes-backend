import mongoose from 'mongoose';

const TokenAddonSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Addon name is required'],
      trim: true,
    },
    extraTokens: {
      type: Number,
      required: [true, 'Extra tokens amount is required'],
      min: [1, 'Extra tokens must be positive'],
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
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'token_addons',
  }
);

export const TokenAddon = mongoose.model('TokenAddon', TokenAddonSchema);
