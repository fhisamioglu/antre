"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.STRIPE_WEBHOOK_SECRET = exports.SUCCESS_FEE_PERCENTAGE = exports.LISTING_FEE_CENTS = exports.stripe = void 0;
exports.createPaymentIntent = createPaymentIntent;
exports.createCheckoutSession = createCheckoutSession;
exports.handlePaymentSuccess = handlePaymentSuccess;
exports.handlePaymentFailure = handlePaymentFailure;
exports.handleCheckoutSessionCompleted = handleCheckoutSessionCompleted;
exports.getUserPayments = getUserPayments;
exports.calculateSuccessFee = calculateSuccessFee;
const stripe_1 = __importDefault(require("stripe"));
const prisma_1 = require("../lib/prisma");
const notifications_1 = require("./notifications");
const types_1 = require("../types");
// Environment variable validation - removes non-null assertions
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
exports.STRIPE_WEBHOOK_SECRET = STRIPE_WEBHOOK_SECRET;
if (!STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY environment variable is required');
}
if (!STRIPE_WEBHOOK_SECRET) {
    throw new Error('STRIPE_WEBHOOK_SECRET environment variable is required');
}
const stripe = new stripe_1.default(STRIPE_SECRET_KEY, {
    apiVersion: '2023-10-16',
});
exports.stripe = stripe;
// Fee amounts in cents
const LISTING_FEE_CENTS = 5000; // $50.00
exports.LISTING_FEE_CENTS = LISTING_FEE_CENTS;
const SUCCESS_FEE_PERCENTAGE = 5; // 5%
exports.SUCCESS_FEE_PERCENTAGE = SUCCESS_FEE_PERCENTAGE;
/**
 * Create a payment intent for direct card payments
 * Race condition prevention: Checks for existing pending payments within transaction
 */
async function createPaymentIntent(params, idempotencyKey) {
    const { userId, listingId, type, amount, offerId } = params;
    // Use transaction to prevent race conditions
    const result = await prisma_1.prisma.$transaction(async (tx) => {
        // Double-check for existing pending payment (race condition prevention)
        const existingPayment = await tx.payment.findFirst({
            where: {
                userId,
                listingId,
                type,
                status: types_1.PaymentStatus.PENDING,
            },
            orderBy: { createdAt: 'desc' },
        });
        // If recent pending payment exists, throw error to prevent duplicate
        if (existingPayment) {
            const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
            if (existingPayment.createdAt > fiveMinutesAgo) {
                throw new Error('A payment is already in progress for this item');
            }
        }
        let finalAmount;
        if (type === 'LISTING_FEE') {
            finalAmount = LISTING_FEE_CENTS;
        }
        else if (type === 'SUCCESS_FEE' && amount) {
            finalAmount = Math.round(amount * SUCCESS_FEE_PERCENTAGE); // 5% of amount in cents
        }
        else {
            throw new Error('Invalid payment parameters');
        }
        // Get user for customer info
        const user = await tx.user.findUnique({
            where: { id: userId },
            select: { email: true, firstName: true, lastName: true },
        });
        if (!user) {
            throw new Error('User not found');
        }
        // Create or retrieve Stripe customer
        let customerId;
        const previousPayment = await tx.payment.findFirst({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });
        if (previousPayment?.metadata && previousPayment.metadata.customerId) {
            customerId = previousPayment.metadata.customerId;
        }
        else {
            const customer = await stripe.customers.create({
                email: user.email,
                name: `${user.firstName} ${user.lastName}`,
                metadata: { userId },
            });
            customerId = customer.id;
        }
        // Create payment intent with idempotency key
        const paymentIntentOptions = {
            amount: finalAmount,
            currency: 'usd',
            customer: customerId,
            metadata: {
                userId,
                listingId,
                type,
                offerId: offerId || '',
                customerId,
            },
            automatic_payment_methods: {
                enabled: true,
            },
        };
        const paymentIntent = idempotencyKey
            ? await stripe.paymentIntents.create(paymentIntentOptions, { idempotencyKey })
            : await stripe.paymentIntents.create(paymentIntentOptions);
        // Create pending payment record within same transaction
        await tx.payment.create({
            data: {
                userId,
                type,
                amount: finalAmount / 100,
                currency: 'USD',
                status: types_1.PaymentStatus.PENDING,
                stripePaymentIntentId: paymentIntent.id,
                listingId,
                offerId,
                metadata: { customerId },
            },
        });
        return {
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
            amount: finalAmount / 100,
        };
    });
    return result;
}
/**
 * Create a checkout session for redirect-based payments
 * Race condition prevention: Checks for existing pending sessions
 */
async function createCheckoutSession(params, idempotencyKey) {
    const { userId, listingId, successUrl, cancelUrl, type, amount, offerId } = params;
    // Use transaction to prevent race conditions
    const result = await prisma_1.prisma.$transaction(async (tx) => {
        // Double-check for existing pending session (race condition prevention)
        const existingPayment = await tx.payment.findFirst({
            where: {
                userId,
                listingId,
                type,
                status: types_1.PaymentStatus.PENDING,
            },
            orderBy: { createdAt: 'desc' },
        });
        if (existingPayment) {
            const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
            if (existingPayment.createdAt > fiveMinutesAgo) {
                throw new Error('A payment session is already in progress for this item');
            }
        }
        let finalAmount;
        let productName;
        let productDescription;
        if (type === 'LISTING_FEE') {
            finalAmount = LISTING_FEE_CENTS;
            productName = 'İlan Yayınlama Ücreti';
            productDescription = 'İlanınızı yayınlamak için ödeme';
        }
        else if (type === 'SUCCESS_FEE' && amount) {
            finalAmount = Math.round(amount * SUCCESS_FEE_PERCENTAGE);
            productName = 'Başarı Komisyonu';
            productDescription = 'Satış başarı komisyonu (%5)';
        }
        else {
            throw new Error('Invalid payment parameters');
        }
        // Get user
        const user = await tx.user.findUnique({
            where: { id: userId },
            select: { email: true, firstName: true, lastName: true },
        });
        if (!user) {
            throw new Error('User not found');
        }
        // Create checkout session with idempotency key
        const sessionOptions = {
            customer_email: user.email,
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: productName,
                            description: productDescription,
                        },
                        unit_amount: finalAmount,
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: successUrl,
            cancel_url: cancelUrl,
            metadata: {
                userId,
                listingId,
                type,
                offerId: offerId || '',
            },
        };
        const session = idempotencyKey
            ? await stripe.checkout.sessions.create(sessionOptions, { idempotencyKey })
            : await stripe.checkout.sessions.create(sessionOptions);
        // Create pending payment record within same transaction
        await tx.payment.create({
            data: {
                userId,
                type,
                amount: finalAmount / 100,
                currency: 'USD',
                status: types_1.PaymentStatus.PENDING,
                stripePaymentIntentId: session.id, // Store session ID temporarily
                listingId,
                offerId,
                metadata: { checkoutSessionId: session.id },
            },
        });
        return {
            sessionId: session.id,
            url: session.url,
            amount: finalAmount / 100,
        };
    });
    return result;
}
/**
 * Handle successful payment from webhook
 * Idempotency: Tracks processed event IDs to prevent duplicate processing
 */
async function handlePaymentSuccess(stripePaymentIntentId, stripeChargeId, eventId) {
    await prisma_1.prisma.$transaction(async (tx) => {
        const payment = await tx.payment.findFirst({
            where: { stripePaymentIntentId },
            include: { user: true },
        });
        if (!payment) {
            console.warn(`Payment not found for intent: ${stripePaymentIntentId}`);
            return;
        }
        if (payment.status === types_1.PaymentStatus.COMPLETED) {
            console.log(`Payment ${payment.id} already completed`);
            return;
        }
        // Build metadata updates
        const metadataUpdates = {
            ...(payment.metadata || {}),
            completedAt: new Date().toISOString(),
        };
        // Track processed event ID for idempotency
        if (eventId) {
            const processedEventIds = payment.metadata?.processedEventIds || [];
            if (processedEventIds.includes(eventId)) {
                console.log(`Event ${eventId} already processed for payment ${payment.id}`);
                return;
            }
            metadataUpdates.processedEventIds = [...processedEventIds, eventId];
        }
        // Update payment status
        await tx.payment.update({
            where: { id: payment.id },
            data: {
                status: types_1.PaymentStatus.COMPLETED,
                stripeChargeId,
                metadata: metadataUpdates,
            },
        });
        // Handle listing fee payment
        if (payment.type === 'LISTING_FEE' && payment.listingId) {
            await tx.listing.update({
                where: { id: payment.listingId },
                data: {
                    status: 'ACTIVE',
                    publishedAt: new Date(),
                },
            });
            // Send notification
            if (payment.user) {
                await (0, notifications_1.notifyPaymentCompleted)({
                    userId: payment.userId,
                    userEmail: payment.user.email,
                    paymentType: 'LISTING_FEE',
                    amount: Number(payment.amount),
                    currency: payment.currency,
                });
            }
        }
        // Handle success fee payment
        if (payment.type === 'SUCCESS_FEE' && payment.offerId) {
            await tx.offer.update({
                where: { id: payment.offerId },
                data: { status: 'ACCEPTED' },
            });
            // Send notification
            if (payment.user) {
                await (0, notifications_1.notifyPaymentCompleted)({
                    userId: payment.userId,
                    userEmail: payment.user.email,
                    paymentType: 'SUCCESS_FEE',
                    amount: Number(payment.amount),
                    currency: payment.currency,
                });
            }
        }
    });
}
/**
 * Handle failed payment from webhook
 * Idempotency: Tracks processed event IDs
 */
async function handlePaymentFailure(stripePaymentIntentId, failureMessage, eventId) {
    await prisma_1.prisma.$transaction(async (tx) => {
        const payment = await tx.payment.findFirst({
            where: { stripePaymentIntentId },
            include: { user: true },
        });
        if (!payment) {
            console.warn(`Payment not found for intent: ${stripePaymentIntentId}`);
            return;
        }
        // Check if already in a terminal state
        if (payment.status === types_1.PaymentStatus.FAILED || payment.status === types_1.PaymentStatus.COMPLETED) {
            console.log(`Payment ${payment.id} already in terminal state: ${payment.status}`);
            return;
        }
        // Build metadata updates
        const metadataUpdates = {
            ...(payment.metadata || {}),
            failureMessage,
            failedAt: new Date().toISOString(),
        };
        // Track processed event ID for idempotency
        if (eventId) {
            const processedEventIds = payment.metadata?.processedEventIds || [];
            if (processedEventIds.includes(eventId)) {
                console.log(`Event ${eventId} already processed for payment ${payment.id}`);
                return;
            }
            metadataUpdates.processedEventIds = [...processedEventIds, eventId];
        }
        await tx.payment.update({
            where: { id: payment.id },
            data: {
                status: types_1.PaymentStatus.FAILED,
                metadata: metadataUpdates,
            },
        });
        // Send notification for payment failure
        if (payment.user) {
            await (0, notifications_1.notifyPaymentFailed)({
                userId: payment.userId,
                userEmail: payment.user.email,
                paymentType: payment.type,
                errorMessage: failureMessage,
            });
        }
    });
}
/**
 * Handle checkout session completed
 * Idempotency: Tracks processed event IDs
 */
async function handleCheckoutSessionCompleted(sessionId, eventId) {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') {
        console.log(`Checkout session ${sessionId} not paid yet`);
        return;
    }
    await prisma_1.prisma.$transaction(async (tx) => {
        // Find payment by session ID
        const payment = await tx.payment.findFirst({
            where: {
                metadata: {
                    path: ['checkoutSessionId'],
                    equals: sessionId,
                },
            },
            include: { user: true },
        });
        if (!payment) {
            console.warn(`Payment not found for session: ${sessionId}`);
            return;
        }
        if (payment.status === types_1.PaymentStatus.COMPLETED) {
            console.log(`Payment ${payment.id} already completed`);
            return;
        }
        // Build metadata updates
        const metadataUpdates = {
            ...(payment.metadata || {}),
            completedAt: new Date().toISOString(),
        };
        // Track processed event ID for idempotency
        if (eventId) {
            const processedEventIds = payment.metadata?.processedEventIds || [];
            if (processedEventIds.includes(eventId)) {
                console.log(`Event ${eventId} already processed for payment ${payment.id}`);
                return;
            }
            metadataUpdates.processedEventIds = [...processedEventIds, eventId];
        }
        // Update with actual payment intent ID and mark as completed
        await tx.payment.update({
            where: { id: payment.id },
            data: {
                status: types_1.PaymentStatus.COMPLETED,
                stripePaymentIntentId: session.payment_intent,
                metadata: metadataUpdates,
            },
        });
        // Handle business logic same as payment intent success
        if (payment.type === 'LISTING_FEE' && payment.listingId) {
            await tx.listing.update({
                where: { id: payment.listingId },
                data: {
                    status: 'ACTIVE',
                    publishedAt: new Date(),
                },
            });
            // Send notification
            if (payment.user) {
                await (0, notifications_1.notifyPaymentCompleted)({
                    userId: payment.userId,
                    userEmail: payment.user.email,
                    paymentType: 'LISTING_FEE',
                    amount: Number(payment.amount),
                    currency: payment.currency,
                });
            }
        }
    });
}
/**
 * Get user payment history
 */
async function getUserPayments(userId) {
    return prisma_1.prisma.payment.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
            listing: {
                select: {
                    title: true,
                    slug: true,
                },
            },
        },
    });
}
/**
 * Calculate success fee for an offer
 */
function calculateSuccessFee(offerAmount) {
    return (offerAmount * SUCCESS_FEE_PERCENTAGE) / 100;
}
//# sourceMappingURL=stripe.js.map