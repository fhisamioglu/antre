/**
 * General API rate limiter
 * 100 requests per 15 minutes per IP/user
 */
export declare const generalLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Authentication endpoint rate limiter
 * 20 requests per 15 minutes per IP/user
 * Skip successful requests to not penalize legitimate users
 */
export declare const authLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Admin endpoint rate limiter
 * 200 requests per 15 minutes per IP/user
 * Higher limit for admin operations
 */
export declare const adminLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * File upload rate limiter
 * 10 requests per hour per IP/user
 * Strict limit to prevent abuse of storage resources
 */
export declare const uploadLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Payment operations rate limiter
 * 5 requests per minute per IP/user
 * Very strict to prevent payment abuse and accidental double-charges
 */
export declare const paymentLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Password reset rate limiter
 * 5 requests per hour per IP
 * Strict limit to prevent email abuse
 */
export declare const passwordResetLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Webhook rate limiter
 * Higher limits for webhook endpoints
 * 1000 requests per 15 minutes
 */
export declare const webhookLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Strict rate limiter for sensitive operations
 * 10 requests per 15 minutes
 */
export declare const strictLimiter: import("express-rate-limit").RateLimitRequestHandler;
declare const _default: {
    generalLimiter: import("express-rate-limit").RateLimitRequestHandler;
    authLimiter: import("express-rate-limit").RateLimitRequestHandler;
    adminLimiter: import("express-rate-limit").RateLimitRequestHandler;
    uploadLimiter: import("express-rate-limit").RateLimitRequestHandler;
    paymentLimiter: import("express-rate-limit").RateLimitRequestHandler;
    passwordResetLimiter: import("express-rate-limit").RateLimitRequestHandler;
    webhookLimiter: import("express-rate-limit").RateLimitRequestHandler;
    strictLimiter: import("express-rate-limit").RateLimitRequestHandler;
};
export default _default;
//# sourceMappingURL=rateLimiter.d.ts.map