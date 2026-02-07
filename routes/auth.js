import express from 'express';
import { signup, login, getMe, forgotPassword, resetPassword, authenticateToken } from '../controllers/AuthController.js';

const router = express.Router();

// Public routes
router.post('/signup', signup);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected routes (require authentication)
router.get('/me', authenticateToken, getMe);

export default router;
