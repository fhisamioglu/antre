import Stripe from 'stripe';
declare const STRIPE_WEBHOOK_SECRET: string | undefined;
declare const stripe: Stripe;
declare const LISTING_FEE_CENTS = 5000;
declare const SUCCESS_FEE_PERCENTAGE = 5;
export interface CreatePaymentIntentParams {
    userId: string;
    listingId: string;
    type: 'LISTING_FEE' | 'SUCCESS_FEE';
    amount?: number;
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
export declare function createPaymentIntent(params: CreatePaymentIntentParams, idempotencyKey?: string): Promise<any>;
/**
 * Create a checkout session for redirect-based payments
 * Race condition prevention: Checks for existing pending sessions
 */
export declare function createCheckoutSession(params: CreateCheckoutSessionParams, idempotencyKey?: string): Promise<any>;
/**
 * Handle successful payment from webhook
 * Idempotency: Tracks processed event IDs to prevent duplicate processing
 */
export declare function handlePaymentSuccess(stripePaymentIntentId: string, stripeChargeId?: string, eventId?: string): Promise<void>;
/**
 * Handle failed payment from webhook
 * Idempotency: Tracks processed event IDs
 */
export declare function handlePaymentFailure(stripePaymentIntentId: string, failureMessage?: string, eventId?: string): Promise<void>;
/**
 * Handle checkout session completed
 * Idempotency: Tracks processed event IDs
 */
export declare function handleCheckoutSessionCompleted(sessionId: string, eventId?: string): Promise<void>;
/**
 * Get user payment history
 */
export declare function getUserPayments(userId: string): Promise<any>;
/**
 * Calculate success fee for an offer
 */
export declare function calculateSuccessFee(offerAmount: number): number;
export { stripe, LISTING_FEE_CENTS, SUCCESS_FEE_PERCENTAGE, STRIPE_WEBHOOK_SECRET };
//# sourceMappingURL=stripe.d.ts.map