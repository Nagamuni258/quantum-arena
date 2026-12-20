// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\index.js
import express from 'express';
import helmet from 'helmet';
import { config } from './config/index.js';
import { connectDB } from './config/database.js';
import { errorHandler, notFoundHandler, corsMiddleware, apiLimiter } from './middleware/index.js';
import {
  authRoutes,
  profileRoutes,
  nutritionRoutes,
  workoutRoutes,
  cheatMealRoutes,
  supplementRoutes,
  couponRoutes,
  recipeRoutes,
  weightRoutes,
  achievementRoutes,
  pantryRoutes,
  goalRoutes,
  formAnalysisRoutes,
  scannerRoutes,
} from './routes/index.js';

const app = express();

// Security middleware
app.use(helmet());
app.set('trust proxy', 1); // correct client IPs for rate limiting behind a proxy
app.use(corsMiddleware);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/nutrition', nutritionRoutes);
app.use('/api/workout', workoutRoutes);
app.use('/api/cheat-meal', cheatMealRoutes);
app.use('/api/supplements', supplementRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/checkout', couponRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/weight', weightRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/pantry', pantryRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/form-analysis', formAnalysisRoutes);
app.use('/api/scanner', scannerRoutes);


// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    await connectDB();
    console.log('✅ Database connected');

    app.listen(config.port, () => {
      console.log(`🚀 FitAI Backend running on port ${config.port}`);
      console.log(`📚 API docs: http://localhost:${config.port}/api`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;