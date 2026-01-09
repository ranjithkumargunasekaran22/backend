const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cart.controller');
const { protect } = require('../middleware/auth.middleware');
const Cart = require('../models/Cart.model');
router.use(protect);
router.get('/', cartController.getCart);
router.post('/add', cartController.addToCart);

// PUT /api/cart/update/:itemId - Update cart item quantity
router.put('/update/:itemId', cartController.updateCartItem);

// DELETE /api/cart/remove/:itemId - Remove item from cart
router.delete('/remove/:itemId', cartController.removeFromCart);


// DELETE /api/cart/clear
router.delete('/clear', async (req, res) => {
  const userId = req.user._id;

  try {
    await Cart.deleteMany({ userId });
    res.json({ success: true, message: 'Cart cleared', data: [] });
  } catch (err) {
    console.error('Error clearing cart:', err);
    res.status(500).json({ success: false, message: 'Failed to clear cart' });
  }
});

module.exports = router;