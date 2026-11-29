import * as productService from '../services/productService.js';
import * as bulkUploadService from '../services/bulkUploadService.js';
import AppError from '../utils/AppError.js';

function resolveImageUrl(req) {
  if (req.file) {
    return `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  }
  return req.body.imageUrl;
}

export async function getProducts(req, res, next) {
  try {
    const query = {
      ...req.query,
      limit: req.query.limit ? Number(req.query.limit) : 500,
    };

    const data = await productService.listProducts(query);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProduct(req, res, next) {
  try {
    const product = await productService.getProductById(req.params.id);
    res.status(200).json({
      success: true,
      data: { product },
    });
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const imageUrl = resolveImageUrl(req);
    if (!imageUrl) {
      return next(new AppError('Either an image file or imageUrl is required.', 400));
    }

    const payload = {
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
      category: req.body.category,
      stock: Number(req.body.stock),
      imageUrl,
    };

    if (req.body.compareAtPrice !== undefined && req.body.compareAtPrice !== '') {
      payload.compareAtPrice = Number(req.body.compareAtPrice);
    }

    const product = await productService.createProduct(payload);

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: { product },
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const updates = { ...req.body };
    if (req.body.price !== undefined) updates.price = Number(req.body.price);
    if (req.body.compareAtPrice !== undefined && req.body.compareAtPrice !== '') {
      updates.compareAtPrice = Number(req.body.compareAtPrice);
    }
    if (req.body.stock !== undefined) updates.stock = Number(req.body.stock);
    if (req.file) {
      updates.imageUrl = resolveImageUrl(req);
    }

    const product = await productService.updateProduct(req.params.id, updates);
    res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      data: { product },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    await productService.deleteProduct(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function bulkUploadProducts(req, res, next) {
  try {
    if (!req.file) {
      return next(new AppError('Please upload an Excel (.xlsx) or CSV (.csv) file.', 400));
    }

    const summary = await bulkUploadService.processBulkUpload(req.file.buffer);
    return res.status(200).json({
      success: true,
      message: `Bulk upload processed: ${summary.successCount} succeeded, ${summary.failureCount} failed.`,
      data: summary,
    });
  } catch (error) {
    return next(error);
  }
}