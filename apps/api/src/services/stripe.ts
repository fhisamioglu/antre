import Stripe from 'stripe';
import { prisma } from '../lib/prisma';
import { notifyPaymentCompleted, notifyPaymentFailed } from './notifications';
import { PaymentStatus } from '../types';
import { Prisma } from '@prisma/client';

// Environment variable validation - removes non-null assertions
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

if (!STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY environment variable is required');
}

if (!STRIPE_WEBHOOK_SECRET) {
  throw new Error('STRIPE_WEBHOOK_SECRET environment variable is required');
}

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

// Fee amounts in cents
const LISTING_FEE_CENTS = 5000; // $50.00
const SUCCESS_FEE_PERCENTAGE = 5; // 5%

export interface CreatePaymentIntentParams {
  userId: string;
  listingId: string;
  type: 'LISTING_FEE' | 'SUCCESS_FEE';
  amount?: number; // For success fee, calculated from offer amount
  offerId?: string;
}

export interface CreateCheckoutSessionParams {
  userId: string;
  listingId: string;
  successUrl: string;
  cancelUrl: string;
  type: 'LISTING_FEE' | 'SUCCESS_FEE';
  amount?: number;
  offerId?: string;
}

/**
 * Create a payment intent for direct card payments
 * Race condition prevention: Checks for existing pending payments within transaction
 */
export async function createPaymentIntent(
  params: CreatePaymentIntentParams,
  idempotencyKey?: string
) {
  const { userId, listingId, type, amount, offerId } = params;

  // Use transaction to prevent race conditions
  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    // Double-check for existing pending payment (race condition prevention)
    const existingPayment = await tx.payment.findFirst({
      where: {
        userId,
        listingId,
        type,
        status: PaymentStatus.PENDING,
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

    let finalAmount: number;

    if (type === 'LISTING_FEE') {
      finalAmount = LISTING_FEE_CENTS;
    } else if (type === 'SUCCESS_FEE' && amount) {
      finalAmount = Math.round(amount * SUCCESS_FEE_PERCENTAGE); // 5% of amount in cents
    } else {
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
    let customerId: string;
    const previousPayment = await tx.payment.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    if (previousPayment?.metadata && (previousPayment.metadata as any).customerId) {
      customerId = (previousPayment.metadata as any).customerId;
    } else {
      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName} ${user.lastName}`,
        metadata: { userId },
      });
      customerId = customer.id;
    }

    // Create payment intent with idempotency key
    const paymentIntentOptions: Stripe.PaymentIntentCreateParams = {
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
        status: PaymentStatus.PENDING,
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
export async function createCheckoutSession(
  params: CreateCheckoutSessionParams,
  idempotencyKey?: string
) {
  const { userId, listingId, successUrl, cancelUrl, type, amount, offerId } = params;

  // Use transaction to prevent race conditions
  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    // Double-check for existing pending session (race condition prevention)
    const existingPayment = await tx.payment.findFirst({
      where: {
        userId,
        listingId,
        type,
        status: PaymentStatus.PENDING,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingPayment) {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      if (existingPayment.createdAt > fiveMinutesAgo) {
        throw new Error('A payment session is already in progress for this item');
      }
    }

    let finalAmount: number;
    let productName: string;
    let productDescription: string;

    if (type === 'LISTING_FEE') {
      finalAmount = LISTING_FEE_CENTS;
      productName = 'İlan Yayınlama Ücreti';
      productDescription = 'İlanınızı yayınlamak için ödeme';
    } else if (type === 'SUCCESS_FEE' && amount) {
      finalAmount = Math.round(amount * SUCCESS_FEE_PERCENTAGE);
      productName = 'Başarı Komisyonu';
      productDescription = 'Satış başarı komisyonu (%5)';
    } else {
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
    const sessionOptions: Stripe.Checkout.SessionCreateParams = {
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
        status: PaymentStatus.PENDING,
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
export async function handlePaymentSuccess(
  stripePaymentIntentId: string,
  stripeChargeId?: string,
  eventId?: string
) {
  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const payment = await tx.payment.findFirst({
      where: { stripePaymentIntentId },
      include: { user: true },
    });

    if (!payment) {
      console.warn(`Payment not found for intent: ${stripePaymentIntentId}`);
      return;
    }

    if (payment.status === PaymentStatus.COMPLETED) {
      console.log(`Payment ${payment.id} already completed`);
      return;
    }

    // Build metadata updates
    const metadataUpdates: any = {
      ...((payment.metadata as object) || {}),
      completedAt: new Date().toISOString(),
    };

    // Track processed event ID for idempotency
    if (eventId) {
      const processedEventIds = ((payment.metadata as any)?.processedEventIds as string[]) || [];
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
        status: PaymentStatus.COMPLETED,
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
        await notifyPaymentCompleted({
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
        await notifyPaymentCompleted({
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
export async function handlePaymentFailure(
  stripePaymentIntentId: string,
  failureMessage?: string,
  eventId?: string
) {
  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const payment = await tx.payment.findFirst({
      where: { stripePaymentIntentId },
      include: { user: true },
    });

    if (!payment) {
      console.warn(`Payment not found for intent: ${stripePaymentIntentId}`);
      return;
    }

    // Check if already in a terminal state
    if (payment.status === PaymentStatus.FAILED || payment.status === PaymentStatus.COMPLETED) {
      console.log(`Payment ${payment.id} already in terminal state: ${payment.status}`);
      return;
    }

    // Build metadata updates
    const metadataUpdates: any = {
      ...((payment.metadata as object) || {}),
      failureMessage,
      failedAt: new Date().toISOString(),
    };

    // Track processed event ID for idempotency
    if (eventId) {
      const processedEventIds = ((payment.metadata as any)?.processedEventIds as string[]) || [];
      if (processedEventIds.includes(eventId)) {
        console.log(`Event ${eventId} already processed for payment ${payment.id}`);
        return;
      }
      metadataUpdates.processedEventIds = [...processedEventIds, eventId];
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.FAILED,
        metadata: metadataUpdates,
      },
    });

    // Send notification for payment failure
    if (payment.user) {
      await notifyPaymentFailed({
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
export async function handleCheckoutSessionCompleted(
  sessionId: string,
  eventId?: string
) {
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status !== 'paid') {
    console.log(`Checkout session ${sessionId} not paid yet`);
    return;
  }

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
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

    if (payment.status === PaymentStatus.COMPLETED) {
      console.log(`Payment ${payment.id} already completed`);
      return;
    }

    // Build metadata updates
    const metadataUpdates: any = {
      ...((payment.metadata as object) || {}),
      completedAt: new Date().toISOString(),
    };

    // Track processed event ID for idempotency
    if (eventId) {
      const processedEventIds = ((payment.metadata as any)?.processedEventIds as string[]) || [];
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
        status: PaymentStatus.COMPLETED,
        stripePaymentIntentId: session.payment_intent as string,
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
        await notifyPaymentCompleted({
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
export async function getUserPayments(userId: string) {
  return prisma.payment.findMany({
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
export function calculateSuccessFee(offerAmount: number): number {
  return (offerAmount * SUCCESS_FEE_PERCENTAGE) / 100;
}

export { stripe, LISTING_FEE_CENTS, SUCCESS_FEE_PERCENTAGE, STRIPE_WEBHOOK_SECRET };
