const User = require('../models/User.model');
const { generateAuthResponse } = require('../services/token.service');
const { sendSuccess, sendError } = require('../utils/response.util');
const { HTTP_STATUS, SUCCESS_MESSAGES, ERROR_MESSAGES } = require('../config/constants');
const { asyncHandler } = require('../middleware/error.middleware');

/**
 * @route   POST /api/auth/register
 * @desc    Register new user
 * @access  Public
 */
// REGISTER (NO TOKEN)
exports.register = asyncHandler(async (req, res) => {
  try {
    const { name, email, password, role, phone, businessName } = req.body;

    if (!name || !email || !password) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Name, email, and password are required');
    }

    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return sendError(res, HTTP_STATUS.CONFLICT, ERROR_MESSAGES.EMAIL_EXISTS);
    }

    const userData = {
      name,
      email,
      password,
      role: role || 'customer',
      phone
    };

    if (role === 'merchant' && businessName) {
      userData.businessName = businessName;
    }

    const user = await User.create(userData);

    sendSuccess(res, HTTP_STATUS.CREATED, SUCCESS_MESSAGES.REGISTER, {
      user: user.getPublicProfile()
    });
  } catch (error) {
    console.error('Register Error:', error);
    sendError(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, error.message || 'Server Error');
  }
});



/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
exports.login = asyncHandler(async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Please provide email and password');
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return sendError(res, HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    if (!user.isActive) {
      return sendError(res, HTTP_STATUS.FORBIDDEN, 'Account has been deactivated');
    }

    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      return sendError(res, HTTP_STATUS.UNAUTHORIZED, ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const authData = generateAuthResponse(user);

    sendSuccess(res, HTTP_STATUS.OK, SUCCESS_MESSAGES.LOGIN, authData);
  } catch (error) {
    console.error(' Login Error:', error); 
    sendError(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, error.message || 'Server Error');
  }
});


/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (client-side token removal)
 * @access  Private
 */
exports.logout = asyncHandler(async (req, res) => {
  sendSuccess(
    res,
    HTTP_STATUS.OK,
    SUCCESS_MESSAGES.LOGOUT
  );
});

/**
 * @route   GET /api/auth/profile
 * @desc    Get current user profile
 * @access  Private
 */
exports.getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  sendSuccess(
    res,
    HTTP_STATUS.OK,
    'Profile retrieved successfully',
    user.getPublicProfile()
  );
});

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
exports.updateProfile = asyncHandler(async (req, res) => {
  const allowedUpdates = ['name', 'phone', 'businessName', 'businessAddress'];
  const updates = {};

  // Filter allowed fields
  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      updates[key] = req.body[key];
    }
  });

  const user = await User.findByIdAndUpdate(
    req.user._id,
    updates,
    { new: true, runValidators: true }
  );

  sendSuccess(
    res,
    HTTP_STATUS.OK,
    SUCCESS_MESSAGES.UPDATED,
    user.getPublicProfile()
  );
});

/**
 * @route   PUT /api/auth/password
 * @desc    Change password
 * @access  Private
 */
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return sendError(
      res,
      HTTP_STATUS.BAD_REQUEST,
      'Please provide current and new password'
    );
  }

  // Get user with password
  const user = await User.findById(req.user._id).select('+password');

  // Verify current password
  const isPasswordCorrect = await user.comparePassword(currentPassword);

  if (!isPasswordCorrect) {
    return sendError(
      res,
      HTTP_STATUS.UNAUTHORIZED,
      'Current password is incorrect'
    );
  }

  // Update password
  user.password = newPassword;
  await user.save();

  sendSuccess(
    res,
    HTTP_STATUS.OK,
    'Password changed successfully'
  );
});