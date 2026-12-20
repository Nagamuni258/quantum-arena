import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from '../config/index.js';

// Origins the Capacitor Android/iOS WebView sends.
const NATIVE_APP_ORIGINS = ['https://localhost', 'http://localhost', 'capacitor://localhost'];

const allowedOrigins = new Set([...config.cors.origins, ...NATIVE_APP_ORIGINS]);

export const corsMiddleware = cors({
  origin(origin, callback) {
    // Same-origin, curl and server-to-server calls send no Origin header.
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: config.cors.credentials,
});

const limitHandler = (req, res) => {
  res.status(429).json({ success: false, message: 'Too many requests, please try again later.' });
};

// Applied to every /api route.
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: limitHandler,
});

// Stricter limit for credential endpoints (login, register, password reset).
// Only failed attempts count, so normal logins are never blocked.
export const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.authMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: limitHandler,
});
