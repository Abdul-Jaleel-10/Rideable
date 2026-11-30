const mongoose = require('mongoose');

/**
 * Connect to MongoDB using MONGODB_URI (compatible with MongoDB Compass local instance).
 */
async function connectDB() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rideable';

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

module.exports = { connectDB, mongoose };

