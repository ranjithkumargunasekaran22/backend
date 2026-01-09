
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const menuController = require('../controllers/menu.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
router.get('/debug/all', async (req, res) => {
  try {
    const MenuItem = require('../models/MenuItem.model');
    const allItems = await MenuItem.find({}).lean();
    
    res.json({
      success: true,
      message: 'Debug: All menu items (no filters)',
      total: allItems.length,
      data: allItems.map(item => ({
        id: item._id,
        title: item.title,
        category: item.category,
        isAvailable: item.isAvailable,
        merchantId: item.merchantId,
        createdAt: item.createdAt
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * AI Routes
 */
router.post(
  '/ai-parse',
  protect,
  restrictTo('merchant'),
  body('text').notEmpty(),
  menuController.parseMenuText
);

router.post(
  '/ai-image',
  protect,
  restrictTo('merchant'),
  body('title').notEmpty(),
  body('description').notEmpty(),
  menuController.generateAIImage
);

/**
 * Public Routes
 */
router.get('/', menuController.getAllMenuItems);

/**
 * Merchant Routes
 */
router.get(
  '/merchant/my-items',
  protect,
  restrictTo('merchant'),
  menuController.getMyItems
);

router.get('/:id', menuController.getMenuItem);

router.post(
  '/',
  protect,
  restrictTo('merchant'),
  upload.single('image'),
  menuController.createMenuItem
);

router.put(
  '/:id',
  protect,
  restrictTo('merchant'),
  upload.single('image'),
  menuController.updateMenuItem
);

router.delete(
  '/:id',
  protect,
  restrictTo('merchant'),
  menuController.deleteMenuItem
);

router.get(
  '/:id/share',
  protect,
  restrictTo('merchant'),
  menuController.getShareLink
);

module.exports = router;
