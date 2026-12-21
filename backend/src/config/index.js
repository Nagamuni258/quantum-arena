// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\config\index.js
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const MIN_SECRET_LENGTH = 32;

// Never sign tokens with a missing, short or placeholder secret. Production
// refuses to start; elsewhere a random one is used until the process exits.
const loadSecret = (name) => {
  const value = process.env[name];
  const isUsable =
    value && value.length >= MIN_SECRET_LENGTH && !/change-in-production|change-this|your-/i.test(value);
  if (isUsable) return value;

  const problem = `${name} must be set to a unique random value of at least ${MIN_SECRET_LENGTH} characters`;
  if (process.env.NODE_ENV === 'production') throw new Error(problem);
  if (process.env.NODE_ENV !== 'test') {
    console.warn(`${problem}. Using a temporary secret: logins will not survive a restart.`);
  }
  return crypto.randomBytes(48).toString('hex');
};

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,

  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/fitai',
    uriTest: process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/fitai_test',
  },

  jwt: {
    secret: loadSecret('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshSecret: loadSecret('JWT_REFRESH_SECRET'),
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