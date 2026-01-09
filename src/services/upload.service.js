
const fs = require('fs').promises;
const path = require('path');

/**
 * Upload Image
 * @param {Object} file - Multer file object
 * @returns {Promise<Object>} Upload result with URL and publicId
 */
const uploadImage = async (file) => {
  try {
    const fileUrl = `/uploads/${file.filename}`;
    
    return {
      url: fileUrl,
      publicId: file.filename,
      success: true
    };
  } catch (error) {
    console.error('Upload image error:', error);
    throw new Error('Image upload failed');
  }
};

/**
 * Delete Image
 * @param {string} publicId - Image public ID or filename
 * @returns {Promise<boolean>}
 */
const deleteImage = async (publicId) => {
  try {
    const filePath = path.join(__dirname, '../../uploads', publicId);
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    console.error('Delete image error:', error);
    return false;
  }
};

/**
 * Validate Image
 * @param {Object} file - File object
 * @returns {boolean}
 */
const validateImage = (file) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  const maxSize = 5 * 1024 * 1024; // 5MB

  if (!allowedTypes.includes(file.mimetype)) {
    throw new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed');
  }

  if (file.size > maxSize) {
    throw new Error('File size exceeds 5MB limit');
  }

  return true;
};

module.exports = {
  uploadImage,
  deleteImage,
  validateImage
};