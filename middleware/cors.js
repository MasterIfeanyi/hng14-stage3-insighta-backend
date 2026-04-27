// middleware/cors.js
import cors from 'cors';

const corsMiddleware = cors({
  origin: process.env.WEB_PORTAL_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Version'],
  optionsSuccessStatus: 200
});

export default corsMiddleware;