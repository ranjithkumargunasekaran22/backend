
const { HTTP_STATUS } = require('../config/constants');

/**
 * Send Success Response
 * @param {Object} res - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Success message
 * @param {*} data - Response data
 */
const sendSuccess = (res, statusCode = HTTP_STATUS.OK, message, data = null) => {
  const response = {
    success: true,
    message,
    ...(data && { data })
  };
  
  return res.status(statusCode).json(response);
};

/**
 * Send Error Response
 * @param {Object} res - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Error message
 * @param {Array} errors - Validation errors (optional)
 */
const sendError = (res, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, message, errors = null) => {
  const response = {
    success: false,
    message,
    ...(errors && { errors })
  };
  
  return res.status(statusCode).json(response);
};

/**
 * Send Paginated Response
 * @param {Object} res - Express response object
 * @param {*} data - Response data
 * @param {Object} pagination - Pagination info
 */
const sendPaginated = (res, data, pagination) => {
  return res.status(HTTP_STATUS.OK).json({
    success: true,
    data,
    pagination
  });
};

module.exports = {
  sendSuccess,
  sendError,
  sendPaginated
};