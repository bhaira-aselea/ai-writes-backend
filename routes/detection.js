import express from 'express';
import { body } from 'express-validator';
import { detectAIText } from '../controllers/DetectionController.js';

const router = express.Router();

/**
 * POST /api/detect
 * Analyze text for AI detection
 */
router.post('/detect',
  body('text')
    .trim()
    .notEmpty().withMessage('Text is required')
    .isLength({ min: 20, max: 10000 }).withMessage('Text must be between 20 and 10,000 characters'),
  detectAIText
);

export default router;
