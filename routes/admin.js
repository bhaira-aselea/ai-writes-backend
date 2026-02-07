import express from 'express';
import { User } from '../models/User.js';
import { Plan } from '../models/Plan.js';
import { TokenAddon } from '../models/TokenAddon.js';
import { getSiteConfig, updateSiteConfig } from '../models/SiteConfig.js';

const router = express.Router();

// ─── ADMIN AUTH MIDDLEWARE ─────────────────────────────────────────────────
// Simple admin key check (session-based admin panel sends this header)
function adminAuth(req, res, next) {
  const adminKey = req.headers['x-admin-key'];
  // In production, use a proper JWT or session-based auth
  // For now, the admin panel sends a shared secret
  if (adminKey === (process.env.ADMIN_SECRET_KEY || 'admin-secret-2024')) {
    return next();
  }
  return res.status(401).json({ error: 'Unauthorized' });
}

router.use(adminAuth);

// ─── DASHBOARD ─────────────────────────────────────────────────────────────
// GET /api/admin/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const freeUsers = await User.countDocuments({ userType: 'Free' });
    const paidUsers = await User.countDocuments({ userType: 'Paid' });

    const tokenAgg = await User.aggregate([
      { $group: { _id: null, totalTokensUsed: { $sum: '$tokensUsed' } } },
    ]);
    const totalTokensUsed = tokenAgg[0]?.totalTokensUsed || 0;

    const config = await getSiteConfig();

    res.json({
      totalUsers,
      freeUsers,
      paidUsers,
      totalTokensUsed,
      totalRevenueINR: 0,  // Will come from payment system later
      totalRevenueUSD: 0,
      activeAIProvider: config.ai?.provider || 'OpenAI',
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ─── PLANS CRUD ────────────────────────────────────────────────────────────
// GET /api/admin/plans
router.get('/plans', async (req, res) => {
  try {
    const plans = await Plan.find().sort({ priceINR: 1 });
    res.json(plans.map(p => ({
      id: p._id.toString(),
      name: p.name,
      tokenLimit: p.tokenLimit,
      priceINR: p.priceINR,
      priceUSD: p.priceUSD,
      currencyVisibility: p.currencyVisibility,
      features: p.features,
      description: p.description,
      recommended: p.recommended,
      active: p.active,
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/plans
router.post('/plans', async (req, res) => {
  try {
    const plan = await Plan.create(req.body);
    res.status(201).json({
      id: plan._id.toString(),
      name: plan.name,
      tokenLimit: plan.tokenLimit,
      priceINR: plan.priceINR,
      priceUSD: plan.priceUSD,
      currencyVisibility: plan.currencyVisibility,
      features: plan.features,
      description: plan.description,
      recommended: plan.recommended,
      active: plan.active,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/admin/plans/:id
router.put('/plans/:id', async (req, res) => {
  try {
    const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    res.json({
      id: plan._id.toString(),
      name: plan.name,
      tokenLimit: plan.tokenLimit,
      priceINR: plan.priceINR,
      priceUSD: plan.priceUSD,
      currencyVisibility: plan.currencyVisibility,
      features: plan.features,
      description: plan.description,
      recommended: plan.recommended,
      active: plan.active,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ─── TOKEN ADDONS CRUD ─────────────────────────────────────────────────────
// GET /api/admin/token-addons
router.get('/token-addons', async (req, res) => {
  try {
    const addons = await TokenAddon.find().sort({ priceINR: 1 });
    res.json(addons.map(a => ({
      id: a._id.toString(),
      name: a.name,
      extraTokens: a.extraTokens,
      priceINR: a.priceINR,
      priceUSD: a.priceUSD,
      currencyVisibility: a.currencyVisibility,
      active: a.active,
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/token-addons
router.post('/token-addons', async (req, res) => {
  try {
    const addon = await TokenAddon.create(req.body);
    res.status(201).json({
      id: addon._id.toString(),
      name: addon.name,
      extraTokens: addon.extraTokens,
      priceINR: addon.priceINR,
      priceUSD: addon.priceUSD,
      currencyVisibility: addon.currencyVisibility,
      active: addon.active,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/admin/token-addons/:id
router.put('/token-addons/:id', async (req, res) => {
  try {
    const addon = await TokenAddon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!addon) return res.status(404).json({ error: 'Add-on not found' });
    res.json({
      id: addon._id.toString(),
      name: addon.name,
      extraTokens: addon.extraTokens,
      priceINR: addon.priceINR,
      priceUSD: addon.priceUSD,
      currencyVisibility: addon.currencyVisibility,
      active: addon.active,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ─── USERS MANAGEMENT ──────────────────────────────────────────────────────
// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users.map(u => ({
      id: u._id.toString(),
      email: u.email,
      username: u.username,
      userType: u.userType,
      planName: u.planName,
      tokensUsed: u.tokensUsed,
      tokensRemaining: u.tokensRemaining,
      paymentStatus: u.paymentStatus,
      blocked: u.blocked,
      joinedAt: u.createdAt.toISOString().split('T')[0],
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/users/add-tokens
router.post('/users/add-tokens', async (req, res) => {
  try {
    const { userId, tokens } = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.tokensRemaining += tokens;
    await user.save();

    res.json({
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      userType: user.userType,
      planName: user.planName,
      tokensUsed: user.tokensUsed,
      tokensRemaining: user.tokensRemaining,
      paymentStatus: user.paymentStatus,
      blocked: user.blocked,
      joinedAt: user.createdAt.toISOString().split('T')[0],
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/admin/users/block
router.post('/users/block', async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.blocked = !user.blocked;
    await user.save();

    res.json({
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      userType: user.userType,
      planName: user.planName,
      tokensUsed: user.tokensUsed,
      tokensRemaining: user.tokensRemaining,
      paymentStatus: user.paymentStatus,
      blocked: user.blocked,
      joinedAt: user.createdAt.toISOString().split('T')[0],
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/admin/users/disable-plan
router.post('/users/disable-plan', async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.planName = null;
    user.planId = null;
    user.userType = 'Free';
    user.paymentStatus = 'N/A';
    await user.save();

    res.json({
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      userType: user.userType,
      planName: user.planName,
      tokensUsed: user.tokensUsed,
      tokensRemaining: user.tokensRemaining,
      paymentStatus: user.paymentStatus,
      blocked: user.blocked,
      joinedAt: user.createdAt.toISOString().split('T')[0],
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ─── PAYMENT CONFIG ─────────────────────────────────────────────────────────
// GET /api/admin/payment-config
router.get('/payment-config', async (req, res) => {
  try {
    const config = await getSiteConfig();
    res.json(config.payment || {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/payment-config
router.post('/payment-config', async (req, res) => {
  try {
    const config = await updateSiteConfig({ payment: req.body });
    res.json(config.payment);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ─── AI CONFIG ──────────────────────────────────────────────────────────────
// GET /api/admin/ai-config
router.get('/ai-config', async (req, res) => {
  try {
    const config = await getSiteConfig();
    res.json(config.ai || {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/ai-config
router.post('/ai-config', async (req, res) => {
  try {
    const config = await updateSiteConfig({ ai: req.body });
    res.json(config.ai);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ─── TOKEN RULES ────────────────────────────────────────────────────────────
// GET /api/admin/token-rules
router.get('/token-rules', async (req, res) => {
  try {
    const config = await getSiteConfig();
    res.json(config.tokenRules || {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/token-rules
router.post('/token-rules', async (req, res) => {
  try {
    const config = await updateSiteConfig({ tokenRules: req.body });
    res.json(config.tokenRules);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
