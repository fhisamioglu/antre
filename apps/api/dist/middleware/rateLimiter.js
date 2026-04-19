"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.strictLimiter = exports.webhookLimiter = exports.passwordResetLimiter = exports.paymentLimiter = exports.uploadLimiter = exports.adminLimiter = exports.authLimiter = exports.generalLimiter = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
/**
 * Key generator that combines IP address with user ID if available
 * This helps prevent rate limit evasion by logged-in users
 */
const createKeyGenerator = (prefix) => {
    return (req) => {
        const userId = req.user?.userId;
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
exports.generalLimiter = (0, express_rate_limit_1.default)({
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
exports.authLimiter = (0, express_rate_limit_1.default)({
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
exports.adminLimiter = (0, express_rate_limit_1.default)({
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
exports.uploadLimiter = (0, express_rate_limit_1.default)({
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
exports.paymentLimiter = (0, express_rate_limit_1.default)({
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
exports.passwordResetLimiter = (0, express_rate_limit_1.default)({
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
exports.webhookLimiter = (0, express_rate_limit_1.default)({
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
exports.strictLimiter = (0, express_rate_limit_1.default)({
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
exports.default = {
    generalLimiter: exports.generalLimiter,
    authLimiter: exports.authLimiter,
    adminLimiter: exports.adminLimiter,
    uploadLimiter: exports.uploadLimiter,
    paymentLimiter: exports.paymentLimiter,
    passwordResetLimiter: exports.passwordResetLimiter,
    webhookLimiter: exports.webhookLimiter,
    strictLimiter: exports.strictLimiter,
};
//# sourceMappingURL=rateLimiter.js.map