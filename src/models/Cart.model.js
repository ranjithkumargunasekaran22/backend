const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  menuItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MenuItem',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
    default: 1
  },
  price: {
    type: Number,
    required: true
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const cartSchema = new mongoose.Schema({
  // User Reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    unique: true,
    index: true
  },

  // Cart Items
  items: [cartItemSchema],

  // Total Amount (calculated)
  totalAmount: {
    type: Number,
    default: 0
  },

  // Coupon/Discount
  couponCode: {
    type: String,
    trim: true
  },

  discount: {
    type: Number,
    default: 0,
    min: 0
  },

  // Final Amount after discount
  finalAmount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

/**
 * Indexes
 */
cartSchema.index({ userId: 1 });
cartSchema.index({ 'items.menuItemId': 1 });

/**
 * Virtual: Item Count
 */
cartSchema.virtual('itemCount').get(function() {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

/**
 * Instance Method: Calculate Total
 */
cartSchema.methods.calculateTotal = function() {
  this.totalAmount = this.items.reduce((total, item) => {
    return total + (item.price * item.quantity);
  }, 0);
  
  this.finalAmount = this.totalAmount - this.discount;
  return this;
};

/**
 * Instance Method: Add Item to Cart
 * @param {Object} item - { menuItemId, quantity, price }
 */
cartSchema.methods.addItem = function(item) {
  const existingItem = this.items.find(
    i => i.menuItemId.toString() === item.menuItemId.toString()
  );

  if (existingItem) {
    // Update quantity if item already exists
    existingItem.quantity += item.quantity;
    existingItem.price = item.price;
  } else {
    // Add new item
    this.items.push({
      menuItemId: item.menuItemId,
      quantity: item.quantity,
      price: item.price,
      addedAt: new Date()
    });
  }

  this.calculateTotal();
  return this;
};

/**
 * Instance Method: Update Item Quantity
 * @param {string} menuItemId - Menu item ID
 * @param {number} quantity - New quantity
 */
cartSchema.methods.updateItemQuantity = function(menuItemId, quantity) {
  const item = this.items.find(
    i => i.menuItemId.toString() === menuItemId.toString()
  );

  if (!item) {
    throw new Error('Item not found in cart');
  }

  if (quantity <= 0) {
    // Remove item if quantity is 0 or less
    this.removeItem(menuItemId);
  } else {
    item.quantity = quantity;
    this.calculateTotal();
  }

  return this;
};

/**
 * Instance Method: Remove Item from Cart
 * @param {string} menuItemId - Menu item ID
 */
cartSchema.methods.removeItem = function(menuItemId) {
  this.items = this.items.filter(
    item => item.menuItemId.toString() !== menuItemId.toString()
  );
  this.calculateTotal();
  return this;
};

/**
 * Instance Method: Clear Cart
 */
cartSchema.methods.clearCart = function() {
  this.items = [];
  this.totalAmount = 0;
  this.discount = 0;
  this.finalAmount = 0;
  this.couponCode = null;
  return this;
};

/**
 * Instance Method: Apply Coupon
 * @param {string} couponCode - Coupon code
 * @param {number} discountAmount - Discount amount
 */
cartSchema.methods.applyCoupon = function(couponCode, discountAmount) {
  this.couponCode = couponCode;
  this.discount = discountAmount;
  this.calculateTotal();
  return this;
};

/**
 * Static Method: Get or Create Cart
 * @param {string} userId - User ID
 * @returns {Promise<Cart>}
 */
cartSchema.statics.getOrCreate = async function(userId) {
  let cart = await this.findOne({ userId });
  
  if (!cart) {
    cart = await this.create({ userId, items: [] });
  }
  
  return cart;
};

/**
 * Pre-save Middleware: Calculate totals
 */
cartSchema.pre('save', function(next) {
  if (this.isModified('items') || this.isModified('discount')) {
    this.calculateTotal();
  }
  next();
});

const Cart = mongoose.model('Cart', cartSchema);

module.exports = Cart;