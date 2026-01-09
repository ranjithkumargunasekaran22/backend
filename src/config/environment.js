/**
 * Validates that required environment variables are present
 * @throws {Error} If required variables are missing
 */
const validateEnvironment = () => {
  const required = [
    'MONGODB_URI',
    'JWT_SECRET',
    'GEMINI_API_KEY' 
  ];

  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please check your .env file'
    );
  }
};

/**
 * Environment Configuration Object
 */
const config = {
  // Server Configuration
  server: {
    port: process.env.PORT || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:8100'
  },

  // Database Configuration
  database: {
    uri: process.env.MONGODB_URI,
  },

  // JWT Configuration
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRE || '7d'
  },

  // Google Gemini AI Configuration (FREE)
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: 'gemini-pro',
    imageModel: 'gemini-pro-vision'
  },

  huggingface: {
    apiKey: process.env.HUGGINGFACE_API_KEY || null,
    model: 'stabilityai/stable-diffusion-xl-base-1.0'
  },

  // DEPRECATED: OpenAI Configuration (kept for reference)
  // openai: {
  //   apiKey: process.env.OPENAI_API_KEY || null,
  //   model: 'gpt-4-turbo-preview',
  //   imageModel: 'dall-e-3'
  // },

  // Optional: Cloudinary Configuration (for advanced image uploads)
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || null,
    apiKey: process.env.CLOUDINARY_API_KEY || null,
    apiSecret: process.env.CLOUDINARY_API_SECRET || null
  },

  // Optional: WhatsApp Configuration
  whatsapp: {
    businessId: process.env.WHATSAPP_BUSINESS_ID || null,
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || null
  },

  // File Upload Configuration
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB
    allowedTypes: (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/png,image/jpg,image/webp').split(',')
  }
};

// Validate environment on module load
if (process.env.NODE_ENV !== 'test') {
  validateEnvironment();
}

module.exports = config;