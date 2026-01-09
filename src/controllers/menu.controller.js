
const MenuItem = require('../models/MenuItem.model');
const aiService = require('../services/ai.service');
const { SUCCESS_MESSAGES, ERROR_MESSAGES } = require('../config/constants');
const { validationResult } = require('express-validator');

/**
 * Parse Menu Text using AI - IMPROVED
 * POST /api/menu/ai-parse
 */
exports.parseMenuText = async (req, res) => {
  try {
    // Validate input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { text } = req.body;

    console.log('Processing AI text:', text);

    // Call AI service
    const result = await aiService.parseMenuItemText(text);

    // Return result (success or fallback)
    return res.status(200).json(result);

  } catch (error) {
    console.error('Parse menu text error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process text',
      error: error.message
    });
  }
};

/**
 * Generate AI Image
 * POST /api/menu/ai-image
 */
exports.generateAIImage = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { title, description } = req.body;

    console.log(' Generating AI image for:', title);

    const result = await aiService.generateMenuImage(title, description);

    if (!result.success) {
      return res.status(500).json(result);
    }

    return res.status(200).json({
      success: true,
      message: 'Image generated successfully',
      data: {
        imageUrl: result.data.url,
        prompt: result.data.prompt
      }
    });

  } catch (error) {
    console.error('Generate AI image error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate image',
      error: error.message
    });
  }
};

/**
 * Get All Menu Items (Public) - FIXED
 * GET /api/menu
 */
exports.getAllMenuItems = async (req, res) => {
  try {
    const { category, search, available } = req.query;

    console.log('Query params:', { category, search, available });

    let query = {};

    // Filter by availability - FIXED: Handle string 'all' properly
    if (available && available !== 'all') {
      query.isAvailable = available === 'true';
      console.log(' Filtering by availability:', query.isAvailable);
    }

    // Filter by category
    if (category && category !== 'all') {
      query.category = category;
      console.log(' Filtering by category:', category);
    }

    // Search in title and description
    if (search) {
      query.$text = { $search: search };
      console.log(' Searching for:', search);
    }

    console.log(' Final query:', JSON.stringify(query));

    // First, let's check total count without filters
    const totalCount = await MenuItem.countDocuments();
    console.log('Total menu items in database:', totalCount);

    // Execute query
    const items = await MenuItem.find(query)
      .populate('merchantId', 'businessName email')
      .sort({ createdAt: -1 })
      .lean();

    console.log(' Found items:', items.length);
    
    // Log first item for debugging
    if (items.length > 0) {
      console.log(' First item sample:', JSON.stringify(items[0], null, 2));
    }

    return res.status(200).json({
      success: true,
      message: 'Menu items retrieved successfully',
      count: items.length,
      totalInDatabase: totalCount,
      data: items
    });

  } catch (error) {
    console.error('Get all menu items error:', error);
    return res.status(500).json({
      success: false,
      message: ERROR_MESSAGES.INTERNAL_ERROR,
      error: error.message
    });
  }
};

/**
 * Get Single Menu Item
 * GET /api/menu/:id
 */
exports.getMenuItem = async (req, res) => {
  try {
    const { id } = req.params;

    console.log('Fetching menu item:', id);

    const item = await MenuItem.findById(id)
      .populate('merchantId', 'businessName email phone')
      .lean();

    if (!item) {
      console.log('Menu item not found:', id);
      return res.status(404).json({
        success: false,
        message: ERROR_MESSAGES.MENU_ITEM_NOT_FOUND
      });
    }

    // Increment views
    await MenuItem.findByIdAndUpdate(id, { $inc: { views: 1 } });

    console.log('Menu item found:', item.title);

    return res.status(200).json({
      success: true,
      message: 'Menu item retrieved successfully',
      data: item
    });

  } catch (error) {
    console.error('Get menu item error:', error);
    return res.status(500).json({
      success: false,
      message: ERROR_MESSAGES.INTERNAL_ERROR,
      error: error.message
    });
  }
};

/**
 * Get Merchant's Items - FIXED
 * GET /api/menu/merchant/my-items
 */
exports.getMyItems = async (req, res) => {
  try {
    const merchantId = req.user._id;

    console.log('Fetching items for merchant:', merchantId);

    const items = await MenuItem.find({ merchantId })
      .sort({ createdAt: -1 })
      .lean();

    console.log('Found merchant items:', items.length);

    return res.status(200).json({
      success: true,
      message: 'Your items retrieved successfully',
      count: items.length,
      data: items
    });

  } catch (error) {
    console.error('Get my items error:', error);
    return res.status(500).json({
      success: false,
      message: ERROR_MESSAGES.INTERNAL_ERROR,
      error: error.message
    });
  }
};

/**
 * Create Menu Item - IMPROVED & FIXED
 * POST /api/menu
 */
exports.createMenuItem = async (req, res) => {
  try {
    const { title, description, price, category, imageType } = req.body;
    const merchantId = req.user._id;

   

    // Validate required fields
    if (!title || !description || !price || !category) {
      console.log('Missing required fields');
      return res.status(400).json({
        success: false,
        message: 'All fields are required (title, description, price, category)'
      });
    }

    // Handle image - FIXED: Better default handling
    let imageData = {
      url: '/uploads/placeholder.jpg',
      type: 'uploaded'
    };

    if (req.file) {
      imageData = {
        url: `/uploads/${req.file.filename}`,
        type: imageType || 'uploaded',
        publicId: req.file.filename
      };
      console.log(' Image data:', imageData);
    }

    // Create menu item with explicit isAvailable field
    const menuItemData = {
      merchantId,
      title: title.trim(),
      description: description.trim(),
      price: parseFloat(price),
      category,
      image: imageData,
      rawInput: req.body.rawInput || null,
      isAvailable: true  // FIXED: Explicitly set to true
    };

    console.log(' Menu item data to save:', JSON.stringify(menuItemData, null, 2));

    const menuItem = await MenuItem.create(menuItemData);

    console.log('Menu item created successfully:', menuItem._id);
    console.log('Menu item details:', JSON.stringify(menuItem.toObject(), null, 2));

    // Verify it was saved by fetching it back
    const savedItem = await MenuItem.findById(menuItem._id).lean();
    console.log(' Verified saved item:', savedItem);

    return res.status(201).json({
      success: true,
      message: SUCCESS_MESSAGES.MENU_CREATED,
      data: menuItem
    });

  } catch (error) {
    console.error(' Create menu item error:', error);
    console.error(' Error stack:', error.stack);
    return res.status(500).json({
      success: false,
      message: 'Failed to create menu item',
      error: error.message
    });
  }
};

/**
 * Update Menu Item
 * PUT /api/menu/:id
 */
exports.updateMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const merchantId = req.user._id;
    const { title, description, price, category, isAvailable } = req.body;

    console.log('Updating menu item:', id);

    // Find item
    const item = await MenuItem.findOne({ _id: id, merchantId });

    if (!item) {
      console.log('Menu item not found or unauthorized:', id);
      return res.status(404).json({
        success: false,
        message: ERROR_MESSAGES.MENU_ITEM_NOT_FOUND
      });
    }

    // Update fields
    if (title) item.title = title.trim();
    if (description) item.description = description.trim();
    if (price) item.price = parseFloat(price);
    if (category) item.category = category;
    if (isAvailable !== undefined) item.isAvailable = isAvailable;

    // Update image if provided
    if (req.file) {
      item.image = {
        url: `/uploads/${req.file.filename}`,
        type: req.body.imageType || 'uploaded',
        publicId: req.file.filename
      };
      console.log(' Updated image:', item.image);
    }

    await item.save();

    console.log(' Menu item updated:', item._id);

    return res.status(200).json({
      success: true,
      message: SUCCESS_MESSAGES.MENU_UPDATED,
      data: item
    });

  } catch (error) {
    console.error('Update menu item error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update menu item',
      error: error.message
    });
  }
};

/**
 * Delete Menu Item
 * DELETE /api/menu/:id
 */
exports.deleteMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const merchantId = req.user._id;

    console.log(' Deleting menu item:', id);

    const item = await MenuItem.findOneAndDelete({ _id: id, merchantId });

    if (!item) {
      console.log('Menu item not found or unauthorized:', id);
      return res.status(404).json({
        success: false,
        message: ERROR_MESSAGES.MENU_ITEM_NOT_FOUND
      });
    }

    console.log('Menu item deleted:', item._id);

    return res.status(200).json({
      success: true,
      message: SUCCESS_MESSAGES.MENU_DELETED,
      data: { deletedId: id }
    });

  } catch (error) {
    console.error(' Delete menu item error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete menu item',
      error: error.message
    });
  }
};

/**
 * Get Share Link
 * GET /api/menu/:id/share
 */
exports.getShareLink = async (req, res) => {
  try {
    const { id } = req.params;
    const merchantId = req.user._id;

    console.log('Generating share link for:', id);

    const item = await MenuItem.findOne({ _id: id, merchantId });

    if (!item) {
      console.log('Menu item not found or unauthorized:', id);
      return res.status(404).json({
        success: false,
        message: ERROR_MESSAGES.MENU_ITEM_NOT_FOUND
      });
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8100';
    const shareUrl = `${frontendUrl}/menu/${item.shareableLink}`;
    const whatsappMessage = item.getWhatsAppMessage();


    return res.status(200).json({
      success: true,
      message: 'Share link generated',
      data: {
        shareUrl,
        whatsappUrl: `https://wa.me/?text=${whatsappMessage}`,
        shareableLink: item.shareableLink
      }
    });

  } catch (error) {
    console.error(' Get share link error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate share link',
      error: error.message
    });
  }
};