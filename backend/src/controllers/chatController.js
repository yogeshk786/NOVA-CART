import * as chatService from '../services/chatService.js';

export async function sendMessage(req, res, next) {
  try {
    const { message, history, cartItems } = req.body;
    const result = await chatService.handleChatMessage({
      message,
      history,
      user: req.user || null,
      cartItems,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
