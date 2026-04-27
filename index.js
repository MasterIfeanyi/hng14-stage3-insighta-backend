// index.js
import 'dotenv/config';
import express from 'express';
import corsMiddleware from './middleware/cors.js';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import morgan from 'morgan';
import { authLimiter, apiLimiter } from './middleware/rateLimiter.js';
import authRoutes from './routes/authRoutes.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 'loopback');

app.use(morgan('dev'));
app.use(corsMiddleware);
app.options('*', corsMiddleware);
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(passport.initialize());

// Auth routes (rate limited)
app.use('/auth', authLimiter, authRoutes);

// API routes (rate limited, authenticated later)
app.use('/api', apiLimiter);

app.get('/', (req, res) => {
  res.json({ status: 'alive', message: 'Insighta Labs+ API' });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = err.message || 'Something went wrong';
  console.error(err);
  res.status(status).json({ status: 'error', message });
});

app.listen(PORT, () => {
  console.log(`Insighta Labs+ server running on http://localhost:${PORT}`);
});