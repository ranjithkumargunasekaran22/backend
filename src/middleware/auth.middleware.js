
const { verifyToken } = require('../services/token.service');
const { sendError } = require('../utils/response.util');
const { HTTP_STATUS, ERROR_MESSAGES, ROLES } = require('../config/constants');
const User = require('../models/User.model');

/**
 * Protect Route - Verify JWT Token
 */
const protect = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_MESSAGES.UNAUTHORIZED
      );
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = verifyToken(token);

    // Get user from database
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        'User no longer exists'
      );
    }

    if (!user.isActive) {
      return sendError(
        res,
        HTTP_STATUS.FORBIDDEN,
        'Account has been deactivated'
      );
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    return sendError(
      res,
      HTTP_STATUS.UNAUTHORIZED,
      error.message || ERROR_MESSAGES.INVALID_TOKEN
    );
  }
};

/**
 * Restrict to Specific Roles
 * @param {...string} roles - Allowed roles
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_MESSAGES.UNAUTHORIZED
      );
    }

    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        HTTP_STATUS.FORBIDDEN,
        ERROR_MESSAGES.FORBIDDEN
      );
    }

    next();
  };
};

/**
 * Optional Auth - Doesn't fail if no token
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.userId).select('-password');
      
      if (user && user.isActive) {
        req.user = user;
      }
    }
  } catch (error) {
    // Continue without user
  }
  
  next();
};

module.exports = {
  protect,
  restrictTo,
  optionalAuth
};