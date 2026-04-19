import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';

import { errorHandler } from './middleware/errorHandler';
import {
  generalLimiter,
  authLimiter,
  adminLimiter,
  uploadLimiter,
  paymentLimiter,
  webhookLimiter,
} from './middleware/rateLimiter';
import { authRouter } from './routes/auth';
import { userRouter } from './routes/users';
import { listingRouter } from './routes/listings';
import { kycRouter } from './routes/kyc';
import { valuationRouter } from './routes/valuations';
import { paymentRouter } from './routes/payments';
import { offerRouter } from './routes/offers';
import { notificationRouter } from './routes/notifications';
import { adminRouter } from './routes/admin';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// Body parsing for JSON and URL-encoded data
// Note: Must be before rate limiting for body-based key generation
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Stripe webhook needs raw body for signature verification
// Must be before body parsing
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// Apply webhook rate limiter to webhook endpoint (before auth routes)
app.use('/api/payments/webhook', webhookLimiter);

// General rate limiter for all API routes (except webhooks)
app.use('/api/', generalLimiter);

// Specific rate limiters for sensitive endpoints
// Auth endpoints - strict limit with skip on success
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

// Admin endpoints - higher limit but still protected
app.use('/api/admin', adminLimiter);

// KYC upload endpoints - strict file upload limit
app.use('/api/kyc/upload', uploadLimiter);

// Payment endpoints - very strict to prevent abuse
app.use('/api/payments', paymentLimiter);
// Note: webhook already handled above with webhookLimiter

// Logging
app.use(morgan('dev'));

// Static files for uploads
app.use('/uploads', express.static(path.resolve(UPLOAD_DIR)));

// Health check (no rate limiting for health checks)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api/listings', listingRouter);
app.use('/api/kyc', kycRouter);
app.use('/api/valuations', valuationRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/offers', offerRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/admin', adminRouter);

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`🚀 API server running on port ${PORT}`);
  console.log(`📊 Rate limiting enabled with differentiated strategies`);
});

export default app;
