import { Router } from 'express';
import { z } from 'zod';
import * as orderController from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = Router();

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, 'Product ID is required'),
        quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
      })
    )
    .min(1, 'Order must contain at least one item'),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2, 'Full name is required'),
    street: z.string().trim().min(3, 'Street address is required'),
    city: z.string().trim().min(2, 'City is required'),
    state: z.string().trim().min(2, 'State is required'),
    postalCode: z.string().trim().min(3, 'Postal code is required'),
    country: z.string().trim().min(2, 'Country is required'),
    phone: z.string().trim().min(6, 'Phone number is required'),
  }),
  paymentToken: z.string().optional(),
});

const updateOrderSchema = z.object({
  orderStatus: z.enum(['processing', 'shipped', 'delivered', 'cancelled']).optional(),
  paymentStatus: z.enum(['pending', 'paid', 'failed']).optional(),
});

router.post('/', protect, validateBody(createOrderSchema), orderController.placeOrder);
router.get('/my-orders', protect, orderController.getMyOrders);
router.get('/', protect, authorize('admin'), orderController.getAllOrders);
router.patch('/:id', protect, authorize('admin'), validateBody(updateOrderSchema), orderController.updateOrder);

export default router;
