const express = require('express');
const router = express.Router();
const Order = require('../models/Order.model');
const Cart = require('../models/Cart.model');
const { protect } = require('../middleware/auth.middleware'); 
router.use(protect);

// ----------------- GET USER ORDERS -----------------
router.get('/', async (req, res) => {
  const userId = req.user._id; 
  try {
    const result = await Order.getUserOrders(userId);
    res.json({ success: true, data: result.orders, pagination: result.pagination });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch orders' });
  }
});

// ----------------- CREATE ORDER -----------------
router.post('/', async (req, res) => {
  const userId = req.user._id;
  const { items, deliveryAddress, paymentMethod, notes, orderNumber } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Cart is empty' });
  }

  try {
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

    const order = new Order({
      userId,
      orderNumber: orderNumber || 'ORD-' + Date.now(),
      items: items.map(i => ({
        menuItemId: i.menuItemId,
        merchantId: i.merchantId,
        title: i.title,
        quantity: i.quantity,
        price: i.price,
        subtotal: i.price * i.quantity
      })),
      subtotal,
      totalAmount: subtotal,
      deliveryAddress: typeof deliveryAddress === 'string' ? { street: deliveryAddress } : deliveryAddress,
      paymentMethod,
      notes
    });

    await order.save();

    // Clear all cart items for this user
    await Cart.deleteMany({ userId });

    res.status(201).json({ success: true, message: 'Order created', data: order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to create order', error: err.message });
  }
});

// ----------------- CANCEL ORDER -----------------
router.put('/cancel/:orderId', async (req, res) => {
  const userId = req.user._id;
  const { reason } = req.body;
  const { orderId } = req.params;

  if (!reason) {
    return res.status(400).json({ success: false, message: 'Cancellation reason required' });
  }

  try {
    const order = await Order.findOne({ _id: orderId, userId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.cancelOrder(reason);
    await order.save();

    res.json({ success: true, message: 'Order cancelled', data: order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to cancel order' });
  }
});

module.exports = router;
