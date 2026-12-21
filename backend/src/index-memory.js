import app from './app.js';
import { config } from './config/index.js';
import { connectDB } from './config/database-memory.js';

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