import { Router } from 'express';
import { z } from 'zod';
import * as chatController from '../controllers/chatController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { chatLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = Router();

const chatSchema = z.object({
  message: z.string().max(500, 'Message cannot exceed 500 characters').optional().default(''),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1000),
      })
    )
    .max(20)
    .optional()
    .default([]),
  cartItems: z
    .array(
      z.object({
        name: z.string().max(200),
        quantity: z.coerce.number().int().min(1),
        price: z.coerce.number().min(0),
      })
    )
    .max(50)
    .optional()
    .default([]),
});

router.get('/history', protect, chatController.getHistory);
router.delete('/history', protect, chatController.clearHistory);
router.post('/', chatLimiter, optionalAuth, validateBody(chatSchema), chatController.sendMessage);

export default router;
