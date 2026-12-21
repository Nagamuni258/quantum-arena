// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\config\index.js
import dotenv from 'dotenv';

dotenv.config();

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,

  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/fitai',
    uriTest: process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/fitai_test',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-in-production-min-32-chars-long',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-in-production-min-32-chars-long',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },

  cors: {
    // Comma-separated list of allowed browser origins.
    origins: (process.env.FRONTEND_URL || 'https://localhost:5173,http://localhost:5173')
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    credentials: true,
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
    authMax: parseInt(process.env.RATE_LIMIT_AUTH_MAX, 10) || 10,
  },

  email: {
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    from: process.env.EMAIL_FROM || 'noreply@fitai.app',
  },

  partners: {
    affiliateBaseUrl: process.env.PARTNER_AFFILIATE_BASE_URL || 'https://partner.example.com',
  },

  ai: {
    poseEstimationApiUrl: process.env.POSE_ESTIMATION_API_URL,
    poseEstimationApiKey: process.env.POSE_ESTIMATION_API_KEY,
  },
};