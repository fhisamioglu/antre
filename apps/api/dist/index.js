"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const errorHandler_1 = require("./middleware/errorHandler");
const rateLimiter_1 = require("./middleware/rateLimiter");
const auth_1 = require("./routes/auth");
const users_1 = require("./routes/users");
const listings_1 = require("./routes/listings");
const kyc_1 = require("./routes/kyc");
const valuations_1 = require("./routes/valuations");
const payments_1 = require("./routes/payments");
const offers_1 = require("./routes/offers");
const notifications_1 = require("./routes/notifications");
const admin_1 = require("./routes/admin");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3001;
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
// Security middleware
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
}));
// Body parsing for JSON and URL-encoded data
// Note: Must be before rate limiting for body-based key generation
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
// Stripe webhook needs raw body for signature verification
// Must be before body parsing
app.use('/api/payments/webhook', express_1.default.raw({ type: 'application/json' }));
// Apply webhook rate limiter to webhook endpoint (before auth routes)
app.use('/api/payments/webhook', rateLimiter_1.webhookLimiter);
// General rate limiter for all API routes (except webhooks)
app.use('/api/', rateLimiter_1.generalLimiter);
// Specific rate limiters for sensitive endpoints
// Auth endpoints - strict limit with skip on success
app.use('/api/auth/login', rateLimiter_1.authLimiter);
app.use('/api/auth/register', rateLimiter_1.authLimiter);
app.use('/api/auth/forgot-password', rateLimiter_1.authLimiter);
// Admin endpoints - higher limit but still protected
app.use('/api/admin', rateLimiter_1.adminLimiter);
// KYC upload endpoints - strict file upload limit
app.use('/api/kyc/upload', rateLimiter_1.uploadLimiter);
// Payment endpoints - very strict to prevent abuse
app.use('/api/payments', rateLimiter_1.paymentLimiter);
// Note: webhook already handled above with webhookLimiter
// Logging
app.use((0, morgan_1.default)('dev'));
// Static files for uploads
app.use('/uploads', express_1.default.static(path_1.default.resolve(UPLOAD_DIR)));
// Health check (no rate limiting for health checks)
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
// API routes
app.use('/api/auth', auth_1.authRouter);
app.use('/api/users', users_1.userRouter);
app.use('/api/listings', listings_1.listingRouter);
app.use('/api/kyc', kyc_1.kycRouter);
app.use('/api/valuations', valuations_1.valuationRouter);
app.use('/api/payments', payments_1.paymentRouter);
app.use('/api/offers', offers_1.offerRouter);
app.use('/api/notifications', notifications_1.notificationRouter);
app.use('/api/admin', admin_1.adminRouter);
// Error handling
app.use(errorHandler_1.errorHandler);
// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});
app.listen(PORT, () => {
    console.log(`🚀 API server running on port ${PORT}`);
    console.log(`📊 Rate limiting enabled with differentiated strategies`);
});
exports.default = app;
//# sourceMappingURL=index.js.map