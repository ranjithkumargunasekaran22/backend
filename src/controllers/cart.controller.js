const Cart = require('../models/Cart.model');
const MenuItem = require('../models/MenuItem.model');
const { sendSuccess, sendError } = require('../utils/response.util');
const { HTTP_STATUS } = require('../config/constants');

/**
 * Get Cart
 * GET /api/cart
 */
exports.getCart = async (req, res) => {
  try {
    const userId = req.user._id;

    let cart = await Cart.findOne({ userId })
      .populate({
        path: 'items.menuItemId',
        select: 'title description price image category merchantId',
        populate: {
          path: 'merchantId',
          select: 'name businessName _id'
        }
      });

    if (!cart) {
      cart = await Cart.create({
        userId,
        items: [],
        totalAmount: 0,
        discount: 0,
        finalAmount: 0
      });
    }

    return sendSuccess(res, HTTP_STATUS.OK, 'Cart retrieved successfully', cart);
  } catch (error) {
    console.error('Get cart error:', error);
    return sendError(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to retrieve cart');
  }
};

/**
 * Add to Cart
 * POST /api/cart/add
 */
exports.addToCart = async (req, res) => {
  try {
    const userId = req.user._id;
    const { menuItemId, quantity = 1 } = req.body;

    console.log(' Add to cart request:', { userId, menuItemId, quantity }); 

    const menuItem = await MenuItem.findById(menuItemId);
    if (!menuItem) {
      console.log('Menu item not found:', menuItemId);
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Menu item not found');
    }

    if (!menuItem.isAvailable) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Menu item is not available');
    }

    let cart = await Cart.findOne({ userId });
    
    if (!cart) {
      console.log(' Creating new cart for user:', userId); 
      cart = new Cart({
        userId,
        items: [],
        totalAmount: 0,
        discount: 0,
        finalAmount: 0
      });
    }

    const existingItemIndex = cart.items.findIndex(
      item => item.menuItemId.toString() === menuItemId
    );

    if (existingItemIndex > -1) {
      cart.items[existingItemIndex].quantity += quantity;
      cart.items[existingItemIndex].price = menuItem.price;
      console.log(' Updated existing item quantity:', cart.items[existingItemIndex].quantity); 
    } else {
      cart.items.push({
        menuItemId,
        quantity,
        price: menuItem.price
      });
      console.log(' Added new item to cart');
    }

    cart.calculateTotal();
    await cart.save();

    await cart.populate({
      path: 'items.menuItemId',
      select: 'title description price image category merchantId',
      populate: {
        path: 'merchantId',
        select: 'name businessName _id'
      }
    });

    // ENHANCED: Calculate and include itemCount in response
    const itemCount = cart.items.reduce((total, item) => total + item.quantity, 0);
    console.log(' Cart updated successfully. Total items:', itemCount); 

    return sendSuccess(res, HTTP_STATUS.OK, 'Item added to cart', {
      ...cart.toObject(),
      itemCount  
    });
  } catch (error) {
    console.error('Add to cart error:', error);
    return sendError(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to add item to cart');
  }
};

/**
 * Update Cart Item
 * PUT /api/cart/update/:itemId
 */
exports.updateCartItem = async (req, res) => {
  try {
    const userId = req.user._id;
    const { itemId } = req.params;
    const { quantity } = req.body;

    if (quantity < 1) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Quantity must be at least 1');
    }

    const cart = await Cart.findOne({ userId });

    if (!cart) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Cart not found');
    }

    const itemIndex = cart.items.findIndex(
      item => item.menuItemId.toString() === itemId
    );

    if (itemIndex === -1) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Item not found in cart');
    }

    cart.items[itemIndex].quantity = quantity;

    cart.calculateTotal();
    await cart.save();

    await cart.populate({
      path: 'items.menuItemId',
      select: 'title description price image category merchantId',
      populate: {
        path: 'merchantId',
        select: 'name businessName _id'
      }
    });

    // ENHANCED: Include itemCount
    const itemCount = cart.items.reduce((total, item) => total + item.quantity, 0);

    return sendSuccess(res, HTTP_STATUS.OK, 'Cart updated successfully', {
      ...cart.toObject(),
      itemCount
    });
  } catch (error) {
    console.error('Update cart error:', error);
    return sendError(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to update cart');
  }
};

/**
 * Remove from Cart
 * DELETE /api/cart/remove/:itemId
 */
exports.removeFromCart = async (req, res) => {
  try {
    const userId = req.user._id;
    const { itemId } = req.params;

    const cart = await Cart.findOne({ userId });

    if (!cart) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Cart not found');
    }

    cart.items = cart.items.filter(
      item => item.menuItemId.toString() !== itemId
    );

    cart.calculateTotal();
    await cart.save();

    await cart.populate({
      path: 'items.menuItemId',
      select: 'title description price image category merchantId',
      populate: {
        path: 'merchantId',
        select: 'name businessName _id'
      }
    });

    //  ENHANCED: Include itemCount
    const itemCount = cart.items.reduce((total, item) => total + item.quantity, 0);

    return sendSuccess(res, HTTP_STATUS.OK, 'Item removed from cart', {
      ...cart.toObject(),
      itemCount
    });
  } catch (error) {
    console.error('Remove from cart error:', error);
    return sendError(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to remove item');
  }
};

/**
 * Clear Cart
 * DELETE /api/cart/clear
 */
exports.clearCart = async (req, res) => {
  try {
    const userId = req.user._id;

    const cart = await Cart.findOne({ userId });

    if (!cart) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Cart not found');
    }

    cart.items = [];
    cart.totalAmount = 0;
    cart.discount = 0;
    cart.finalAmount = 0;
    cart.couponCode = null;
    
    await cart.save();

    // Populate for consistency
    await cart.populate({
      path: 'items.menuItemId',
      select: 'title description price image category merchantId',
      populate: {
        path: 'merchantId',
        select: 'name businessName _id'
      }
    });

    //  ENHANCED: Include itemCount (will be 0)
    const itemCount = 0;

    return sendSuccess(res, HTTP_STATUS.OK, 'Cart cleared successfully', {
      ...cart.toObject(),
      itemCount
    });
  } catch (error) {
    console.error('Clear cart error:', error);
    return sendError(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to clear cart');
  }
};