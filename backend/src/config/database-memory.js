import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

let mongoServer = null;

// Use MongoDB 6.0.x (smaller download) for the memory server
const MONGOMS_VERSION = process.env.MONGOMS_VERSION || '6.0.18';

export const connectDB = async () => {
  if (mongoose.connection.readyState >= 1) return;

  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fitai', {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 3000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.warn('⚠️ Real MongoDB not available, starting in-memory server...');
    mongoServer = await MongoMemoryServer.create({
      binary: {
        version: MONGOMS_VERSION,
      },
    });
    const uri = mongoServer.getUri();
    await mongoose.connect(uri, {
      maxPoolSize: 10,
      socketTimeoutMS: 45000,
    });
    console.log('✅ In-memory MongoDB started for development');

    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });
  }
};

export const disconnectDB = async () => {
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
};
