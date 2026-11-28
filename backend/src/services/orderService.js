import Order from '../models/Order.js';
import Product from '../models/Product.js';
import AppError from '../utils/AppError.js';

export function calculateOrderTotal(itemsWithPrice) {
  const total = itemsWithPrice.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return Math.round(total * 100) / 100;
}

export async function createOrder(customerId, { items, shippingAddress, paymentToken }) {
  if (!items || items.length === 0) {
    throw new AppError('Your cart is empty.', 400);
  }

  const productIds = items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  const orderItems = [];
  for (const item of items) {
    const product = productMap.get(String(item.productId));
    if (!product) {
      throw new AppError(`Product ${item.productId} no longer exists.`, 404);
    }
    if (product.stock < item.quantity) {
      throw new AppError(
        `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${item.quantity}.`,
        400
      );
    }
    orderItems.push({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity: item.quantity,
    });
  }

  // Simulated payment check: passing "fail" as paymentToken lets reviewers test failed payments cleanly.
  const paymentFailed = paymentToken === 'fail';
  const totalAmount = calculateOrderTotal(orderItems);

  if (paymentFailed) {
    throw new AppError('Payment processing failed. Please verify your payment details and try again.', 402);
  }

  // Decrement stock only when payment succeeds.
  const decremented = [];
  try {
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new AppError(`"${item.name}" went out of stock during checkout.`, 409);
      }
      decremented.push(item);
    }
  } catch (err) {
    // Roll back any already-decremented stock on partial failure.
    await Promise.all(
      decremented.map((item) => Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } }))
    );
    throw err;
  }

  const order = await Order.create({
    customer: customerId,
    items: orderItems,
    totalAmount,
    shippingAddress,
    paymentStatus: 'paid',
    orderStatus: 'processing',
  });

  return order;
}

export async function getCustomerOrders(customerId) {
  return Order.find({ customer: customerId }).sort({ createdAt: -1 }).lean();
}

export async function getAllOrders() {
  return Order.find()
    .populate('customer', 'name email')
    .sort({ createdAt: -1 })
    .lean();
}

export async function updateOrderStatus(orderId, { orderStatus, paymentStatus }) {
  const updates = {};
  if (orderStatus) updates.orderStatus = orderStatus;
  if (paymentStatus) updates.paymentStatus = paymentStatus;

  const order = await Order.findByIdAndUpdate(orderId, updates, {
    new: true,
    runValidators: true,
  }).populate('customer', 'name email');

  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  return order;
}
