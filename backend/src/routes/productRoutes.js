import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import * as productController from '../controllers/productController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import AppError from '../utils/AppError.js';

const router = Router();

const uploadsDir = path.resolve('uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `product-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const uploadImage = multer({
  storage: imageStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|jpg|png|webp|gif)$/.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only JPEG, PNG, WebP, or GIF images are allowed.', 400));
    }
  },
});

const uploadSpreadsheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.csv') {
      cb(null, true);
    } else {
      cb(new AppError('Only .xlsx and .csv files are supported for bulk upload.', 400));
    }
  },
});

const productCreateSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(150),
  description: z.string().trim().min(1, 'Description is required').max(2000),
  price: z.coerce.number().positive('Price must be greater than 0'),
  category: z.string().trim().min(1, 'Category is required'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  imageUrl: z.string().trim().url('Image URL must be valid').optional().or(z.literal('')),
});

const productUpdateSchema = productCreateSchema.partial();

router.get('/', productController.getProducts);
router.get('/:id', productController.getProduct);

router.post(
  '/bulk-upload',
  protect,
  authorize('admin'),
  uploadSpreadsheet.single('file'),
  productController.bulkUploadProducts
);

router.post(
  '/',
  protect,
  authorize('admin'),
  uploadImage.single('image'),
  validateBody(productCreateSchema),
  productController.createProduct
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  uploadImage.single('image'),
  validateBody(productUpdateSchema),
  productController.updateProduct
);

router.delete('/:id', protect, authorize('admin'), productController.deleteProduct);

export default router;
