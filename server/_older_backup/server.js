// "dotenv/config" must be the FIRST import so .env is loaded before anything reads process.env.
import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

const PORT = process.env.PORT || 5000;

const start = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
  }
  await connectDB();
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
};

start().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
