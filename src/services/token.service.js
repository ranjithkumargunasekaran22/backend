
const jwt = require('jsonwebtoken');
const config = require('../config/environment');

/**
 * Generate JWT Token
 * @param {Object} payload - Token payload (userId, role, etc.)
 * @returns {string} JWT token
 */
const generateToken = (payload) => {
  try {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn
    });
  } catch (error) {
    throw new Error('Token generation failed');
  }
};

/**
 * Verify JWT Token
 * @param {string} token - JWT token
 * @returns {Object} Decoded token payload
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token has expired');
    }
    throw new Error('Invalid token');
  }
};

/**
 * Decode Token (without verification)
 * @param {string} token - JWT token
 * @returns {Object} Decoded token
 */
const decodeToken = (token) => {
  try {
    return jwt.decode(token);
  } catch (error) {
    throw new Error('Token decoding failed');
  }
};

/**
 * Generate Auth Response
 * @param {Object} user - User object
 * @returns {Object} Auth response with token and user data
 */
const generateAuthResponse = (user) => {
  const payload = {
    userId: user._id,
    role: user.role,
    email: user.email
  };

  const token = generateToken(payload);
  const userProfile = user.getPublicProfile ? user.getPublicProfile() : user;

  return {
    token,
    user: userProfile
  };
};

module.exports = {
  generateToken,
  verifyToken,
  decodeToken,
  generateAuthResponse
};