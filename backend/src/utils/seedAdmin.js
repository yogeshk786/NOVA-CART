import mongoose from 'mongoose';
import env, { validateRequiredEnv } from '../config/env.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import logger from './logger.js';

const SAMPLE_PRODUCTS = [
  {
    name: 'AeroBook Pro 14 Laptop',
    description: '14-inch lightweight laptop with 16GB RAM, 512GB NVMe SSD, and all-day battery life.',
    price: 999.99,
    category: 'Laptops',
    stock: 15,
    imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop',
  },
  {
    name: 'CloudBook Air 13 Laptop',
    description: 'Affordable everyday laptop with 8GB RAM, 256GB SSD, and crisp Full HD display.',
    price: 549.99,
    category: 'Laptops',
    stock: 20,
    imageUrl: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop',
  },
  {
    name: 'SonicPulse Wireless Headphones',
    description: 'Active noise-canceling over-ear Bluetooth headphones with 40-hour battery.',
    price: 179.99,
    category: 'Audio',
    stock: 25,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop',
  },
  {
    name: 'ErgoKey Mechanical Keyboard',
    description: 'Compact 75% wireless mechanical keyboard with tactile switches and RGB backlight.',
    price: 89.99,
    category: 'Accessories',
    stock: 0,
    imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&auto=format&fit=crop',
  },
  {
    name: 'ChronoFit Smart Watch',
    description: 'Fitness and health tracking smartwatch with AMOLED display and GPS.',
    price: 149.99,
    category: 'Wearables',
    stock: 12,
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop',
  },
  {
    name: 'PixelGlide Wireless Mouse',
    description: 'Ergonomic silent-click wireless mouse with adjustable DPI.',
    price: 34.99,
    category: 'Accessories',
    stock: 40,
    imageUrl: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&auto=format&fit=crop',
  },
];

async function seed() {
  validateRequiredEnv();
  await mongoose.connect(env.mongoUri);

  const existingAdmin = await User.findOne({ email: env.adminEmail.toLowerCase() });
  if (!existingAdmin) {
    await User.create({
      name: env.adminName,
      email: env.adminEmail,
      password: env.adminPassword,
      role: 'admin',
    });
    logger.info(`Seeded admin account: ${env.adminEmail}`);
  } else {
    logger.info(`Admin account already exists: ${env.adminEmail}`);
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    await Product.insertMany(SAMPLE_PRODUCTS);
    logger.info(`Seeded ${SAMPLE_PRODUCTS.length} sample products.`);
  } else {
    logger.info(`Products collection already has ${productCount} items; skipping product seed.`);
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  logger.error('Seed failed', err);
  process.exit(1);
});
