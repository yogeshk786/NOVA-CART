import Product from '../models/Product.js';
import AppError from '../utils/AppError.js';

export async function listProducts({ search, category, minPrice, maxPrice, sort, page = 1, limit = 500 }) {
  const filter = {};

  if (category && category !== 'all') {
    filter.category = { $regex: new RegExp(`^${escapeRegex(category.trim())}$`, 'i') };
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
      filter.price.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
      filter.price.$lte = Number(maxPrice);
    }
    if (Object.keys(filter.price).length === 0) {
      delete filter.price;
    }
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'price_asc') sortOption = { price: 1 };
  else if (sort === 'price_desc') sortOption = { price: -1 };
  else if (sort === 'name_asc') sortOption = { name: 1 };

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(1000, Math.max(1, Number(limit) || 500));
  const skip = (safePage - 1) * safeLimit;

  const [products, total, categories] = await Promise.all([
    Product.find(filter).sort(sortOption).skip(skip).limit(safeLimit).lean(),
    Product.countDocuments(filter),
    Product.distinct('category'),
  ]);

  return {
    products,
    categories: categories.sort(),
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

export async function getProductById(productId) {
  const product = await Product.findById(productId).lean();
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  return product;
}

export async function createProduct(payload) {
  return Product.create(payload);
}

export async function updateProduct(productId, payload) {
  const product = await Product.findByIdAndUpdate(productId, payload, {
    new: true,
    runValidators: true,
  });
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  return product;
}

export async function deleteProduct(productId) {
  const product = await Product.findByIdAndDelete(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  return product;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}