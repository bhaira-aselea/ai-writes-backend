import { Plan } from '../models/Plan.js';
import { TokenAddon } from '../models/TokenAddon.js';
import { getSiteConfig } from '../models/SiteConfig.js';

/**
 * Seeds default data if the database is empty.
 * Called once after MongoDB connects on server startup.
 */
export async function seedDefaults() {
  try {
    // Seed default plans if none exist
    const planCount = await Plan.countDocuments();
    if (planCount === 0) {
      console.log('🌱 Seeding default plans...');
      await Plan.insertMany([
        {
          name: 'Normal',
          tokenLimit: 5000,
          priceINR: 0,
          priceUSD: 0,
          currencyVisibility: 'BOTH',
          features: ['5,000 tokens/month', 'Basic humanization', 'Standard support', 'Limited history'],
          description: 'Perfect for trying out our service',
          recommended: false,
          active: true,
        },
        {
          name: 'Pro',
          tokenLimit: 50000,
          priceINR: 499,
          priceUSD: 5.99,
          currencyVisibility: 'BOTH',
          features: ['50,000 tokens/month', 'Advanced humanization', 'Priority support', 'Unlimited history', 'Multiple AI models', 'Custom settings'],
          description: 'For professionals and content creators',
          recommended: true,
          active: true,
        },
        {
          name: 'Advance',
          tokenLimit: 200000,
          priceINR: 1499,
          priceUSD: 17.99,
          currencyVisibility: 'BOTH',
          features: ['200,000 tokens/month', 'Premium humanization', '24/7 dedicated support', 'Unlimited history', 'All AI models', 'API access', 'Team collaboration'],
          description: 'For teams and heavy users',
          recommended: false,
          active: true,
        },
      ]);
      console.log('✓ Default plans seeded');
    }

    // Seed default token addons if none exist
    const addonCount = await TokenAddon.countDocuments();
    if (addonCount === 0) {
      console.log('🌱 Seeding default token add-ons...');
      await TokenAddon.insertMany([
        { name: 'Small Top-up', extraTokens: 5000, priceINR: 99, priceUSD: 1.19, currencyVisibility: 'BOTH', active: true },
        { name: 'Medium Top-up', extraTokens: 20000, priceINR: 299, priceUSD: 3.59, currencyVisibility: 'BOTH', active: true },
        { name: 'Large Top-up', extraTokens: 50000, priceINR: 599, priceUSD: 7.19, currencyVisibility: 'INR', active: true },
      ]);
      console.log('✓ Default token add-ons seeded');
    }

    // Ensure site config exists with defaults
    const config = await getSiteConfig();
    console.log(`✓ Site config ready (AI: ${config.ai?.provider || 'OpenAI'}, Guest tokens: ${config.tokenRules?.guestFreeTokens || 500})`);

  } catch (error) {
    console.error('⚠ Seed error (non-fatal):', error.message);
  }
}
