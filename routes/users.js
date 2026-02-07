import express from 'express';
import { User } from '../models/User.js';
import { Plan } from '../models/Plan.js';
import { getSiteConfig } from '../models/SiteConfig.js';

const router = express.Router();

// ─── USER SYNC (called by client after Firebase login/signup) ───────────────
// POST /api/users/sync
// Body: { firebaseUid, email }
// Creates or updates user in MongoDB when they login via Firebase
router.post('/sync', async (req, res) => {
  try {
    const { firebaseUid, email } = req.body;

    if (!firebaseUid || !email) {
      return res.status(400).json({ error: 'firebaseUid and email are required' });
    }

    // Find existing user by firebaseUid or email
    let user = await User.findOne({
      $or: [{ firebaseUid }, { email: email.toLowerCase() }],
    });

    if (user) {
      // Update firebaseUid if missing (e.g. user existed before Firebase was added)
      if (!user.firebaseUid) {
        user.firebaseUid = firebaseUid;
        await user.save();
      }
    } else {
      // Create new user with default free tokens
      const config = await getSiteConfig();
      const freeTokens = config.tokenRules?.loggedInFreeTokens || 5000;

      user = await User.create({
        firebaseUid,
        email: email.toLowerCase(),
        userType: 'Free',
        tokensRemaining: freeTokens,
        tokensUsed: 0,
        paymentStatus: 'N/A',
        blocked: false,
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id.toString(),
        email: user.email,
        userType: user.userType,
        planName: user.planName,
        tokensUsed: user.tokensUsed,
        tokensRemaining: user.tokensRemaining,
        blocked: user.blocked,
      },
    });
  } catch (error) {
    console.error('User sync error:', error);
    res.status(500).json({ error: error.message || 'Failed to sync user' });
  }
});

// ─── GET CURRENT USER PROFILE ───────────────────────────────────────────────
// GET /api/users/me?firebaseUid=xxx
router.get('/me', async (req, res) => {
  try {
    const { firebaseUid } = req.query;
    if (!firebaseUid) {
      return res.status(400).json({ error: 'firebaseUid is required' });
    }

    const user = await User.findOne({ firebaseUid });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user._id.toString(),
      email: user.email,
      userType: user.userType,
      planName: user.planName,
      tokensUsed: user.tokensUsed,
      tokensRemaining: user.tokensRemaining,
      blocked: user.blocked,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ─── PUBLIC PLANS (for client website) ──────────────────────────────────────
// GET /api/users/plans  (public — no auth needed)
router.get('/plans', async (req, res) => {
  try {
    const plans = await Plan.find({ active: true }).sort({ priceINR: 1 });
    const config = await getSiteConfig();

    res.json({
      plans: plans.map(p => ({
        id: p._id.toString(),
        name: p.name,
        description: p.description || '',
        tokenLimit: p.tokenLimit,
        priceINR: p.priceINR,
        priceUSD: p.priceUSD,
        currencyVisibility: p.currencyVisibility,
        features: p.features || [],
        recommended: p.recommended || false,
      })),
      tokenRules: {
        guestFreeTokens: config.tokenRules?.guestFreeTokens || 500,
        loggedInFreeTokens: config.tokenRules?.loggedInFreeTokens || 5000,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
