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

export async function getHistory(req, res, next) {
  try {
    const messages = await chatService.getUserChatHistory(req.user._id);
    res.status(200).json({
      success: true,
      data: { messages },
    });
  } catch (error) {
    next(error);
  }
}

export async function clearHistory(req, res, next) {
  try {
    await chatService.clearUserChatHistory(req.user._id);
    res.status(200).json({
      success: true,
      message: 'Chat history cleared.',
    });
  } catch (error) {
    next(error);
  }
}

export async function generateCopy(req, res, next) {
  try {
    const { name, imageUrl } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Product name is required.',
      });
    }
    const result = await chatService.generateProductCopy({
      name: name.trim(),
      imageUrl,
    });
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}