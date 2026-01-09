const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const { IMAGE_TYPES, CATEGORIES } = require('../config/constants');

const menuItemSchema = new mongoose.Schema({
  merchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 100
  },

  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },

  price: {
    type: Number,
    required: true,
    min: 0
  },

  category: {
    type: String,
    enum: CATEGORIES,
    default: 'Other'
  },

  image: {
    url: { type: String, required: true },
    type: {
      type: String,
      enum: Object.values(IMAGE_TYPES),
      required: true
    },
    publicId: String,
    aiPrompt: String
  },

  isAvailable: {
    type: Boolean,
    default: true
  },

  rawInput: String,

  shareableLink: {
    type: String,
    unique: true,
    default: () => uuidv4()
  },

  views: { type: Number, default: 0 },
  orders: { type: Number, default: 0 }

}, { timestamps: true });

menuItemSchema.index({ merchantId: 1, createdAt: -1 });
menuItemSchema.index({ category: 1 });
menuItemSchema.index({ isAvailable: 1 });
menuItemSchema.index({ title: 'text', description: 'text' });

menuItemSchema.virtual('shareUrl').get(function () {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8100';
  return `${frontendUrl}/menu/${this.shareableLink}`;
});

menuItemSchema.methods.incrementViews = async function () {
  this.views += 1;
  return this.save();
};

menuItemSchema.methods.incrementOrders = async function () {
  this.orders += 1;
  return this.save();
};
menuItemSchema.methods.getWhatsAppMessage = function () {
  const message =
    `🍽️ Check out this item!\n\n` +
    `*${this.title}*\n` +
    `${this.description}\n\n` +
    `💰 Price: $${this.price}\n\n` +
    `🔗 ${this.shareUrl}`;

  return encodeURIComponent(message);
};

const MenuItem = mongoose.model('MenuItem', menuItemSchema);
module.exports = MenuItem;
