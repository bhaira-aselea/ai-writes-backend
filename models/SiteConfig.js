import mongoose from 'mongoose';

/**
 * Singleton document storing all site-wide configs:
 * - Payment settings (Razorpay)
 * - AI provider settings
 * - Token rules (guest free tokens, logged-in free tokens, tokens per word)
 */
const SiteConfigSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: 'site_config',
    },

    // Payment Configuration
    payment: {
      razorpayKeyId: { type: String, default: '' },
      razorpayKeySecret: { type: String, default: '' },
      mode: { type: String, enum: ['Test', 'Live'], default: 'Test' },
      allowedCurrency: { type: String, enum: ['INR', 'USD'], default: 'INR' },
    },

    // AI Provider Configuration
    ai: {
      provider: { type: String, enum: ['OpenAI', 'Anthropic', 'Google'], default: 'OpenAI' },
      apiKey: { type: String, default: '' },
      model: { type: String, default: 'gpt-4o' },
      enabled: { type: Boolean, default: true },
    },

    // Token Rules
    tokenRules: {
      guestFreeTokens: { type: Number, default: 500, min: 0 },
      loggedInFreeTokens: { type: Number, default: 5000, min: 0 },
      tokensPerWord: { type: Number, default: 2, min: 1 },
    },
  },
  {
    timestamps: true,
    collection: 'site_config',
  }
);

export const SiteConfig = mongoose.model('SiteConfig', SiteConfigSchema);

/**
 * Get or create the singleton site config document
 */
export async function getSiteConfig() {
  let config = await SiteConfig.findById('site_config');
  if (!config) {
    config = await SiteConfig.create({ _id: 'site_config' });
  }
  return config;
}

/**
 * Update site config
 */
export async function updateSiteConfig(updates) {
  const config = await getSiteConfig();
  Object.assign(config, updates);
  await config.save();
  return config;
}
