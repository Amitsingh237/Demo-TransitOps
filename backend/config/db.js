const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Set connection timeout to 3 seconds for faster fallback check
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/transitops', {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    global.useLocalMockDB = false;
  } catch (error) {
    console.warn(`============================================================`);
    console.warn(`WARNING: Failed to connect to MongoDB: ${error.message}`);
    console.warn(`Switching database provider to Resilient File-Based Mock DB.`);
    console.warn(`Data will persist to 'backend/data/db_mock.json'.`);
    console.warn(`============================================================`);
    global.useLocalMockDB = true;
  }
};

module.exports = connectDB;
