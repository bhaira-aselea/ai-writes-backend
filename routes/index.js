import express from 'express';
import transformationRoutes from './transformations.js';
import adminRoutes from './admin.js';
import userRoutes from './users.js';
import authRoutes from './auth.js';
import detectionRoutes from './detection.js';

const router = express.Router();

// Root
router.get("/", (req, res) => {
  res.json({ message: "API running", status: "ok" });
});

// API Routes
router.use('/api/auth', authRoutes);             // Authentication endpoints
router.use('/api', transformationRoutes);       // POST /api/transform, GET /api/transformations, etc.
router.use('/api', detectionRoutes);            // POST /api/detect - AI detection
router.use('/api/admin', adminRoutes);           // Admin panel endpoints
router.use('/api/users', userRoutes);            // User sync & public plans

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

export default router;
