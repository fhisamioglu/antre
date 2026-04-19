import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';

/**
 * Key generator that combines IP address with user ID if available
 * This helps prevent rate limit evasion by logged-in users
 */
const createKeyGenerator = (prefix: string) => {
  return (req: Request): string => {
    const userId = (req as any).user?.userId;
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    return userId ? `${prefix}:${ip}:${userId}` : `${prefix}:${ip}`;
  };
};

/**
 * Standard rate limit headers configuration
 */
const standardHeaders = true;
const legacyHeaders = false;

/**
 * General API rate limiter
 * 100 requests per 15 minutes per IP/user
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: {
    error: 'Too many requests from this IP, please try again after 15 minutes.',
    retryAfter: '15 minutes',
  },
  standardHeaders,
  legacyHeaders,
  keyGenerator: createKeyGenerator('general'),
});

/**
 * Authentication endpoint rate limiter
 * 20 requests per 15 minutes per IP/user
 * Skip successful requests to not penalize legitimate users
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: {
    error: 'Too many authentication attempts, please try again after 15 minutes.',
    retryAfter: '15 minutes',
  },
  standardHeaders,
  legacyHeaders,
  keyGenerator: createKeyGenerator('auth'),
  skipSuccessfulRequests: true, // Don't count successful logins/register
});

/**
 * Admin endpoint rate limiter
 * 200 requests per 15 minutes per IP/user
 * Higher limit for admin operations
 */
export const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: {
    error: 'Admin rate limit exceeded, please try again after 15 minutes.',
    retryAfter: '15 minutes',
  },
  standardHeaders,
  legacyHeaders,
  keyGenerator: createKeyGenerator('admin'),
});

/**
 * File upload rate limiter
 * 10 requests per hour per IP/user
 * Strict limit to prevent abuse of storage resources
 */
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: {
    error: 'Upload limit exceeded. You can upload up to 10 files per hour.',
    retryAfter: '1 hour',
  },
  standardHeaders,
  legacyHeaders,
  keyGenerator: createKeyGenerator('upload'),
});

/**
 * Payment operations rate limiter
 * 5 requests per minute per IP/user
 * Very strict to prevent payment abuse and accidental double-charges
 */
export const paymentLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  message: {
    error: 'Too many payment attempts. Please wait a minute before trying again.',
    retryAfter: '1 minute',
  },
  standardHeaders,
  legacyHeaders,
  keyGenerator: createKeyGenerator('payment'),
});

/**
 * Password reset rate limiter
 * 5 requests per hour per IP
 * Strict limit to prevent email abuse
 */
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: {
    error: 'Too many password reset requests. Please try again after an hour.',
    retryAfter: '1 hour',
  },
  standardHeaders,
  legacyHeaders,
  keyGenerator: createKeyGenerator('password-reset'),
});

/**
 * Webhook rate limiter
 * Higher limits for webhook endpoints
 * 1000 requests per 15 minutes
 */
export const webhookLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  message: {
    error: 'Webhook rate limit exceeded.',
  },
  standardHeaders,
  legacyHeaders,
  keyGenerator: createKeyGenerator('webhook'),
});

/**
 * Strict rate limiter for sensitive operations
 * 10 requests per 15 minutes
 */
export const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: {
    error: 'Rate limit exceeded for this sensitive operation. Please try again after 15 minutes.',
    retryAfter: '15 minutes',
  },
  standardHeaders,
  legacyHeaders,
  keyGenerator: createKeyGenerator('strict'),
});

export default {
  generalLimiter,
  authLimiter,
  adminLimiter,
  uploadLimiter,
  paymentLimiter,
  passwordResetLimiter,
  webhookLimiter,
  strictLimiter,
};
