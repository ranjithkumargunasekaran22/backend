const mongoose = require('mongoose');
const { ORDER_STATUS, PAYMENT_STATUS } = require('../config/constants');

const orderItemSchema = new mongoose.Schema({
  menuItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MenuItem',
    required: true
  },
  merchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  price: {
    type: Number,
    required: true
  },
  subtotal: {
    type: Number,
    required: true
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  // Order Number
  orderNumber: {
    type: String,
    unique: true,
    required: true
  },

  // Customer Reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },

  // Order Items
  items: [orderItemSchema],

  // Amounts
  subtotal: {
    type: Number,
    required: true
  },

  discount: {
    type: Number,
    default: 0
  },

  tax: {
    type: Number,
    default: 0
  },

  deliveryFee: {
    type: Number,
    default: 0
  },

  totalAmount: {
    type: Number,
    required: true
  },

  // Order Status
  status: {
    type: String,
    enum: Object.values(ORDER_STATUS),
    default: ORDER_STATUS.PENDING
  },

  // Payment Information
  paymentStatus: {
    type: String,
    enum: Object.values(PAYMENT_STATUS),
    default: PAYMENT_STATUS.PENDING
  },

  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'online', 'wallet'],
    default: 'cash'
  },

  transactionId: {
    type: String
  },

  // Delivery Information
  deliveryAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
    phone: String
  },

  // Additional Information
  notes: {
    type: String,
    maxlength: 500
  },

  couponCode: {
    type: String
  },

  // Timestamps for status changes
  confirmedAt: Date,
  preparingAt: Date,
  readyAt: Date,
  deliveredAt: Date,
  cancelledAt: Date,

  // Cancellation Reason
  cancellationReason: {
    type: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

/**
 * Indexes for Performance
 */
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ 'items.merchantId': 1 });

/**
 * Pre-save Middleware: Generate Order Number
 */
orderSchema.pre('save', async function(next) {
  if (this.isNew && !this.orderNumber) {
    const date = new Date();
    const dateStr = date.getFullYear().toString().slice(-2) + 
                   (date.getMonth() + 1).toString().padStart(2, '0') + 
                   date.getDate().toString().padStart(2, '0');
    
    const count = await mongoose.model('Order').countDocuments();
    this.orderNumber = `ORD-${dateStr}-${(count + 1).toString().padStart(5, '0')}`;
  }
  next();
});

/**
 * Instance Method: Update Status
 * @param {string} newStatus - New order status
 */
orderSchema.methods.updateStatus = function(newStatus) {
  this.status = newStatus;
  
  // Set timestamp based on status
  const now = new Date();
  switch(newStatus) {
    case ORDER_STATUS.CONFIRMED:
      this.confirmedAt = now;
      break;
    case ORDER_STATUS.PREPARING:
      this.preparingAt = now;
      break;
    case ORDER_STATUS.READY:
      this.readyAt = now;
      break;
    case ORDER_STATUS.DELIVERED:
      this.deliveredAt = now;
      this.paymentStatus = PAYMENT_STATUS.COMPLETED;
      break;
    case ORDER_STATUS.CANCELLED:
      this.cancelledAt = now;
      break;
  }
  
  return this;
};

/**
 * Instance Method: Cancel Order
 * @param {string} reason - Cancellation reason
 */
orderSchema.methods.cancelOrder = function(reason) {
  this.status = ORDER_STATUS.CANCELLED;
  this.cancelledAt = new Date();
  this.cancellationReason = reason;
  return this;
};

/**
 * Static Method: Get User Orders
 * @param {string} userId - User ID
 * @param {Object} options - Query options (page, limit, status)
 * @returns {Promise<Object>}
 */
orderSchema.statics.getUserOrders = async function(userId, options = {}) {
  const { page = 1, limit = 10, status } = options;
  const skip = (page - 1) * limit;

  const query = { userId };
  if (status) {
    query.status = status;
  }

  const [orders, total] = await Promise.all([
    this.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('items.menuItemId', 'title image')
      .populate('items.merchantId', 'name businessName'),
    this.countDocuments(query)
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

/**
 * Static Method: Get Merchant Orders
 * @param {string} merchantId - Merchant ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>}
 */
orderSchema.statics.getMerchantOrders = async function(merchantId, options = {}) {
  const { page = 1, limit = 10, status } = options;
  const skip = (page - 1) * limit;

  const query = { 'items.merchantId': merchantId };
  if (status) {
    query.status = status;
  }

  const [orders, total] = await Promise.all([
    this.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name email phone')
      .populate('items.menuItemId', 'title image'),
    this.countDocuments(query)
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;