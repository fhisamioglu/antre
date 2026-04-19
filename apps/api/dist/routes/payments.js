"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const prisma_1 = require("../lib/prisma");
const types_1 = require("../types");
const stripe_1 = require("../services/stripe");
const router = (0, express_1.Router)();
exports.paymentRouter = router;
// Validation schemas
const createListingPaymentSchema = zod_1.z.object({
    listingId: zod_1.z.string().uuid(),
});
// Amount no longer accepted from frontend - will be calculated from offer
const createSuccessFeeSchema = zod_1.z.object({
    offerId: zod_1.z.string().uuid(),
    // amount removed - must be calculated from offer in backend
});
const createCheckoutSessionSchema = zod_1.z.object({
    listingId: zod_1.z.string().uuid(),
    successUrl: zod_1.z.string().url(),
    cancelUrl: zod_1.z.string().url(),
});
// Create payment intent for listing fee
router.post('/create-listing-payment', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { listingId } = createListingPaymentSchema.parse(req.body);
    // Verify listing belongs to user
    const listing = await prisma_1.prisma.listing.findUnique({
        where: { id: listingId },
        select: { sellerId: true, status: true, title: true },
    });
    if (!listing) {
        return res.status(404).json({ error: 'İlan bulunamadı' });
    }
    if (listing.sellerId !== req.user.userId) {
        return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
    }
    if (listing.status !== 'PENDING_REVIEW') {
        return res.status(400).json({ error: 'İlan zaten aktif veya reddedilmiş' });
    }
    // Check for existing pending payment for this listing
    const existingPayment = await prisma_1.prisma.payment.findFirst({
        where: {
            userId: req.user.userId,
            listingId,
            type: 'LISTING_FEE',
            status: types_1.PaymentStatus.PENDING,
        },
        orderBy: { createdAt: 'desc' },
    });
    // If there's a pending payment created within last 24 hours, return it (idempotency)
    if (existingPayment && existingPayment.stripePaymentIntentId) {
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        if (existingPayment.createdAt > oneDayAgo) {
            // Retrieve existing payment intent from Stripe
            try {
                const paymentIntent = await stripe_1.stripe.paymentIntents.retrieve(existingPayment.stripePaymentIntentId);
                if (paymentIntent.status === 'requires_payment_method' || paymentIntent.status === 'requires_confirmation') {
                    return res.json({
                        clientSecret: paymentIntent.client_secret,
                        paymentIntentId: paymentIntent.id,
                        amount: existingPayment.amount,
                    });
                }
            }
            catch (stripeError) {
                // If retrieve fails, continue to create new payment intent
                console.log('Existing payment intent expired or invalid, creating new one');
            }
        }
    }
    // Generate idempotency key
    const idempotencyKey = `payment-${req.user.userId}-${listingId}-${Date.now()}`;
    const result = await (0, stripe_1.createPaymentIntent)({
        userId: req.user.userId,
        listingId,
        type: 'LISTING_FEE',
    }, idempotencyKey);
    res.json({
        clientSecret: result.clientSecret,
        paymentIntentId: result.paymentIntentId,
        amount: result.amount,
    });
}));
// Create payment intent for success fee
router.post('/create-success-fee', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { offerId } = createSuccessFeeSchema.parse(req.body);
    // Get offer and verify - amount comes from offer, not frontend
    const offer = await prisma_1.prisma.offer.findUnique({
        where: { id: offerId },
        include: {
            listing: {
                select: { sellerId: true, title: true, id: true },
            },
        },
    });
    if (!offer) {
        return res.status(404).json({ error: 'Teklif bulunamadı' });
    }
    if (offer.listing.sellerId !== req.user.userId) {
        return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
    }
    // Backend calculates success fee from offer amount - prevents manipulation
    const offerAmount = Number(offer.amount);
    const feeAmount = (0, stripe_1.calculateSuccessFee)(offerAmount);
    const amountInCents = Math.round(feeAmount * 100);
    // Check for existing pending payment for this offer
    const existingPayment = await prisma_1.prisma.payment.findFirst({
        where: {
            userId: req.user.userId,
            offerId,
            type: 'SUCCESS_FEE',
            status: types_1.PaymentStatus.PENDING,
        },
        orderBy: { createdAt: 'desc' },
    });
    // If there's a pending payment created within last 24 hours, return it (idempotency)
    if (existingPayment && existingPayment.stripePaymentIntentId) {
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        if (existingPayment.createdAt > oneDayAgo) {
            try {
                const paymentIntent = await stripe_1.stripe.paymentIntents.retrieve(existingPayment.stripePaymentIntentId);
                if (paymentIntent.status === 'requires_payment_method' || paymentIntent.status === 'requires_confirmation') {
                    return res.json({
                        clientSecret: paymentIntent.client_secret,
                        paymentIntentId: paymentIntent.id,
                        amount: existingPayment.amount,
                        successFee: feeAmount,
                        calculatedFrom: offerAmount,
                    });
                }
            }
            catch (stripeError) {
                console.log('Existing payment intent expired or invalid, creating new one');
            }
        }
    }
    // Generate idempotency key
    const idempotencyKey = `payment-${req.user.userId}-${offer.listing.id}-${offerId}-${Date.now()}`;
    const result = await (0, stripe_1.createPaymentIntent)({
        userId: req.user.userId,
        listingId: offer.listingId,
        offerId,
        type: 'SUCCESS_FEE',
        amount: amountInCents, // Backend calculated amount
    }, idempotencyKey);
    res.json({
        clientSecret: result.clientSecret,
        paymentIntentId: result.paymentIntentId,
        amount: result.amount,
        successFee: feeAmount,
        calculatedFrom: offerAmount, // Show user what the fee was calculated from
    });
}));
// Create checkout session for listing fee (alternative to payment intent)
router.post('/create-checkout-session', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { listingId, successUrl, cancelUrl } = createCheckoutSessionSchema.parse(req.body);
    // Verify listing
    const listing = await prisma_1.prisma.listing.findUnique({
        where: { id: listingId },
        select: { sellerId: true, status: true },
    });
    if (!listing) {
        return res.status(404).json({ error: 'İlan bulunamadı' });
    }
    if (listing.sellerId !== req.user.userId) {
        return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
    }
    // Check for existing pending session for this listing
    const existingPayment = await prisma_1.prisma.payment.findFirst({
        where: {
            userId: req.user.userId,
            listingId,
            type: 'LISTING_FEE',
            status: types_1.PaymentStatus.PENDING,
        },
        orderBy: { createdAt: 'desc' },
    });
    // If there's a pending session created within last 24 hours, try to return it
    if (existingPayment && existingPayment.metadata) {
        const metadata = existingPayment.metadata;
        if (metadata.checkoutSessionId) {
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            if (existingPayment.createdAt > oneDayAgo) {
                try {
                    const session = await stripe_1.stripe.checkout.sessions.retrieve(metadata.checkoutSessionId);
                    if (session.status === 'open') {
                        return res.json({
                            sessionId: session.id,
                            url: session.url,
                            amount: existingPayment.amount,
                        });
                    }
                }
                catch (stripeError) {
                    console.log('Existing checkout session expired or invalid, creating new one');
                }
            }
        }
    }
    // Generate idempotency key
    const idempotencyKey = `checkout-${req.user.userId}-${listingId}-${Date.now()}`;
    const result = await (0, stripe_1.createCheckoutSession)({
        userId: req.user.userId,
        listingId,
        successUrl,
        cancelUrl,
        type: 'LISTING_FEE',
    }, idempotencyKey);
    res.json({
        sessionId: result.sessionId,
        url: result.url,
        amount: result.amount,
    });
}));
// Webhook handler - must use raw body for signature verification
router.post('/webhook', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!sig) {
        return res.status(400).json({ error: 'Missing stripe-signature header' });
    }
    if (!endpointSecret) {
        return res.status(500).json({ error: 'Webhook secret not configured' });
    }
    let event;
    try {
        event = stripe_1.stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    }
    catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    console.log(`Webhook received: ${event.type}`);
    // Event idempotency: Check if event was already processed
    const existingEvent = await prisma_1.prisma.payment.findFirst({
        where: {
            metadata: {
                path: ['processedEventIds'],
                array_contains: event.id,
            },
        },
    });
    if (existingEvent) {
        console.log(`Event ${event.id} already processed, skipping`);
        return res.json({ received: true, alreadyProcessed: true });
    }
    // Handle events
    try {
        switch (event.type) {
            case 'payment_intent.succeeded': {
                const paymentIntent = event.data.object;
                await (0, stripe_1.handlePaymentSuccess)(paymentIntent.id, paymentIntent.latest_charge, event.id // Pass event ID for idempotency tracking
                );
                break;
            }
            case 'payment_intent.payment_failed': {
                const failedPayment = event.data.object;
                await (0, stripe_1.handlePaymentFailure)(failedPayment.id, failedPayment.last_payment_error?.message, event.id // Pass event ID for idempotency tracking
                );
                break;
            }
            case 'checkout.session.completed': {
                const session = event.data.object;
                await (0, stripe_1.handleCheckoutSessionCompleted)(session.id, event.id); // Pass event ID
                break;
            }
            default:
                console.log(`Unhandled event type: ${event.type}`);
        }
    }
    catch (err) {
        console.error('Error processing webhook:', err);
        // Still return 200 to avoid Stripe retrying for non-recoverable errors
    }
    res.json({ received: true });
}));
// Get user payments
router.get('/my-payments', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const payments = await (0, stripe_1.getUserPayments)(req.user.userId);
    res.json({ payments });
}));
// Get payment details
router.get('/:id', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const payment = await prisma_1.prisma.payment.findUnique({
        where: { id: req.params.id },
        include: {
            listing: {
                select: { title: true, slug: true },
            },
        },
    });
    if (!payment) {
        return res.status(404).json({ error: 'Ödeme kaydı bulunamadı' });
    }
    if (payment.userId !== req.user.userId) {
        return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
    }
    res.json({ payment });
}));
//# sourceMappingURL=payments.js.map