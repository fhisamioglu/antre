import { KycStatus } from '../types';
export declare enum NotificationType {
    OFFER_RECEIVED = "offer_received",
    OFFER_ACCEPTED = "offer_accepted",
    OFFER_REJECTED = "offer_rejected",
    OFFER_WITHDRAWN = "offer_withdrawn",
    KYC_STATUS_CHANGE = "kyc_status_change",
    KYC_SUBMITTED = "kyc_submitted",
    PAYMENT_COMPLETED = "payment_completed",
    PAYMENT_FAILED = "payment_failed",
    LISTING_APPROVED = "listing_approved",
    LISTING_REJECTED = "listing_rejected",
    LISTING_PUBLISHED = "listing_published",
    MESSAGE_RECEIVED = "message_received"
}
interface EmailNotificationParams {
    to: string;
    subject: string;
    html: string;
    text?: string;
}
interface CreateNotificationParams {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    actionUrl?: string;
}
/**
 * Create in-app notification
 */
export declare function createNotification(params: CreateNotificationParams): Promise<any>;
/**
 * Send email notification (Resend integration ready)
 */
export declare function sendEmailNotification(params: EmailNotificationParams): Promise<void>;
/**
 * Notify seller when they receive an offer
 */
export declare function notifyOfferReceived(params: {
    sellerId: string;
    sellerEmail: string;
    listingTitle: string;
    offerAmount: number;
    currency: string;
    offerId: string;
}): Promise<void>;
/**
 * Notify buyer when their offer is accepted
 */
export declare function notifyOfferAccepted(params: {
    buyerId: string;
    buyerEmail: string;
    listingTitle: string;
    offerAmount: number;
    currency: string;
    offerId: string;
}): Promise<void>;
/**
 * Notify buyer when their offer is rejected
 */
export declare function notifyOfferRejected(params: {
    buyerId: string;
    buyerEmail: string;
    listingTitle: string;
    offerId: string;
}): Promise<void>;
/**
 * Notify user when KYC status changes
 */
export declare function notifyKycStatusChange(params: {
    userId: string;
    userEmail: string;
    status: KycStatus;
    notes?: string;
}): Promise<void>;
/**
 * Notify admins when new KYC is submitted
 */
export declare function notifyKycSubmitted(params: {
    adminIds: string[];
    userName: string;
    userEmail: string;
    kycType: string;
}): Promise<void>;
/**
 * Notify user about payment completion
 */
export declare function notifyPaymentCompleted(params: {
    userId: string;
    userEmail: string;
    paymentType: string;
    amount: number;
    currency: string;
}): Promise<void>;
/**
 * Notify user about payment failure
 */
export declare function notifyPaymentFailed(params: {
    userId: string;
    userEmail: string;
    paymentType: string;
    errorMessage?: string;
}): Promise<void>;
/**
 * Notify seller when listing is approved
 */
export declare function notifyListingApproved(params: {
    sellerId: string;
    sellerEmail: string;
    listingTitle: string;
    listingSlug: string;
}): Promise<void>;
/**
 * Notify seller when listing is rejected
 */
export declare function notifyListingRejected(params: {
    sellerId: string;
    sellerEmail: string;
    listingTitle: string;
    adminNotes?: string;
}): Promise<void>;
/**
 * Get unread notification count for user
 */
export declare function getUnreadCount(userId: string): Promise<number>;
/**
 * Get user notifications
 */
export declare function getUserNotifications(userId: string, limit?: number, offset?: number): Promise<any>;
/**
 * Mark notification as read
 */
export declare function markAsRead(notificationId: string, userId: string): Promise<any>;
/**
 * Mark all notifications as read
 */
export declare function markAllAsRead(userId: string): Promise<any>;
/**
 * Delete old notifications (for cleanup)
 */
export declare function deleteOldNotifications(days?: number): Promise<any>;
export {};
//# sourceMappingURL=notifications.d.ts.map