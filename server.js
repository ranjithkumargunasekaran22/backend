
require('dotenv').config();
const app = require('./src/app');
const connectDatabase = require('./src/config/database');

// Configuration
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

/**
 * Initialize Database Connection
 */
const startServer = async () => {
  try {
   
    await connectDatabase();
    console.log(' Database connected successfully');

    // Start Express Server
    app.listen(PORT, () => {
      console.log('='.repeat(50));
      console.log(` YumBlock Backend Server Running`);
      console.log(` Environment: ${NODE_ENV}`);
      console.log(` Server URL: http://localhost:${PORT}`);
      console.log(`Health Check: http://localhost:${PORT}/api/health`);
      console.log('='.repeat(50));
    });
  } catch (error) {
    console.error(' Failed to start server:', error.message);
    process.exit(1);
  }
};

/**
 * Handle Unhandled Promise Rejections
 */
process.on('unhandledRejection', (err) => {
  console.error(' Unhandled Promise Rejection:', err.message);
  console.error(err.stack);
  process.exit(1);
});

/**
 * Handle Uncaught Exceptions
 */
process.on('uncaughtException', (err) => {
  console.error(' Uncaught Exception:', err.message);
  console.error(err.stack);
  process.exit(1);
});

/**
 * Graceful Shutdown
 */
process.on('SIGTERM', () => {
  console.log('⚠️ SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

// Start the server
startServer();