import * as orderService from '../services/orderService.js';

export async function placeOrder(req, res, next) {
  try {
    const order = await orderService.createOrder(req.user._id, req.body);
    res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      data: { order },
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const orders = await orderService.getCustomerOrders(req.user._id);
    res.status(200).json({
      success: true,
      data: { orders },
    });
  } catch (error) {
    next(error);
  }
}

export async function getAllOrders(_req, res, next) {
  try {
    const orders = await orderService.getAllOrders();
    res.status(200).json({
      success: true,
      data: { orders },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateOrder(req, res, next) {
  try {
    const order = await orderService.updateOrderStatus(req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Order updated successfully.',
      data: { order },
    });
  } catch (error) {
    next(error);
  }
}
