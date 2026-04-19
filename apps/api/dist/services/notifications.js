"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationType = void 0;
exports.createNotification = createNotification;
exports.sendEmailNotification = sendEmailNotification;
exports.notifyOfferReceived = notifyOfferReceived;
exports.notifyOfferAccepted = notifyOfferAccepted;
exports.notifyOfferRejected = notifyOfferRejected;
exports.notifyKycStatusChange = notifyKycStatusChange;
exports.notifyKycSubmitted = notifyKycSubmitted;
exports.notifyPaymentCompleted = notifyPaymentCompleted;
exports.notifyPaymentFailed = notifyPaymentFailed;
exports.notifyListingApproved = notifyListingApproved;
exports.notifyListingRejected = notifyListingRejected;
exports.getUnreadCount = getUnreadCount;
exports.getUserNotifications = getUserNotifications;
exports.markAsRead = markAsRead;
exports.markAllAsRead = markAllAsRead;
exports.deleteOldNotifications = deleteOldNotifications;
const prisma_1 = require("../lib/prisma");
const types_1 = require("../types");
// Notification types
var NotificationType;
(function (NotificationType) {
    NotificationType["OFFER_RECEIVED"] = "offer_received";
    NotificationType["OFFER_ACCEPTED"] = "offer_accepted";
    NotificationType["OFFER_REJECTED"] = "offer_rejected";
    NotificationType["OFFER_WITHDRAWN"] = "offer_withdrawn";
    NotificationType["KYC_STATUS_CHANGE"] = "kyc_status_change";
    NotificationType["KYC_SUBMITTED"] = "kyc_submitted";
    NotificationType["PAYMENT_COMPLETED"] = "payment_completed";
    NotificationType["PAYMENT_FAILED"] = "payment_failed";
    NotificationType["LISTING_APPROVED"] = "listing_approved";
    NotificationType["LISTING_REJECTED"] = "listing_rejected";
    NotificationType["LISTING_PUBLISHED"] = "listing_published";
    NotificationType["MESSAGE_RECEIVED"] = "message_received";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
// Notification titles in Turkish
const NOTIFICATION_TITLES = {
    [NotificationType.OFFER_RECEIVED]: 'Yeni Teklif Alındı',
    [NotificationType.OFFER_ACCEPTED]: 'Teklifiniz Kabul Edildi',
    [NotificationType.OFFER_REJECTED]: 'Teklifiniz Reddedildi',
    [NotificationType.OFFER_WITHDRAWN]: 'Teklif Geri Çekildi',
    [NotificationType.KYC_STATUS_CHANGE]: 'KYC Durumu Güncellendi',
    [NotificationType.KYC_SUBMITTED]: 'Yeni KYC Başvurusu',
    [NotificationType.PAYMENT_COMPLETED]: 'Ödeme Başarılı',
    [NotificationType.PAYMENT_FAILED]: 'Ödeme Başarısız',
    [NotificationType.LISTING_APPROVED]: 'İlanınız Onaylandı',
    [NotificationType.LISTING_REJECTED]: 'İlanınız Reddedildi',
    [NotificationType.LISTING_PUBLISHED]: 'İlanınız Yayınlandı',
    [NotificationType.MESSAGE_RECEIVED]: 'Yeni Mesaj',
};
/**
 * Create in-app notification
 */
async function createNotification(params) {
    try {
        const notification = await prisma_1.prisma.notification.create({
            data: {
                userId: params.userId,
                type: params.type,
                title: params.title,
                message: params.message,
                actionUrl: params.actionUrl,
            },
        });
        return notification;
    }
    catch (error) {
        console.error('Error creating notification:', error);
        // Don't throw - notifications should not break main flow
        return null;
    }
}
/**
 * Send email notification (Resend integration ready)
 */
async function sendEmailNotification(params) {
    const resendApiKey = process.env.RESEND_API_KEY;
    if (!resendApiKey) {
        console.warn('RESEND_API_KEY not configured, skipping email notification');
        return;
    }
    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${resendApiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: process.env.EMAIL_FROM || 'noreply@antre.co',
                to: params.to,
                subject: params.subject,
                html: params.html,
                text: params.text,
            }),
        });
        if (!response.ok) {
            const error = await response.text();
            console.error('Resend API error:', error);
        }
    }
    catch (error) {
        console.error('Error sending email notification:', error);
    }
}
/**
 * Notify seller when they receive an offer
 */
async function notifyOfferReceived(params) {
    const { sellerId, sellerEmail, listingTitle, offerAmount, currency, offerId } = params;
    const message = `"${listingTitle}" ilanınıza ${offerAmount.toLocaleString('tr-TR')} ${currency} değerinde yeni bir teklif aldınız.`;
    const actionUrl = `/dashboard/seller/offers/${offerId}`;
    // Create in-app notification
    await createNotification({
        userId: sellerId,
        type: NotificationType.OFFER_RECEIVED,
        title: NOTIFICATION_TITLES[NotificationType.OFFER_RECEIVED],
        message,
        actionUrl,
    });
    // Send email notification
    await sendEmailNotification({
        to: sellerEmail,
        subject: `Antre - ${NOTIFICATION_TITLES[NotificationType.OFFER_RECEIVED]}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #111827;">${NOTIFICATION_TITLES[NotificationType.OFFER_RECEIVED]}</h2>
        <p>Merhaba,</p>
        <p>${message}</p>
        <p>
          <a href="${process.env.FRONTEND_URL}${actionUrl}" 
             style="background-color: #111827; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Teklifi Görüntüle
          </a>
        </p>
        <p style="color: #6B7280; font-size: 14px;">
          Bu e-postayı Antre platformundan alıyorsunuz.
        </p>
      </div>
    `,
        text: `${NOTIFICATION_TITLES[NotificationType.OFFER_RECEIVED]}\n\n${message}\n\nTeklifi görüntülemek için: ${process.env.FRONTEND_URL}${actionUrl}`,
    });
}
/**
 * Notify buyer when their offer is accepted
 */
async function notifyOfferAccepted(params) {
    const { buyerId, buyerEmail, listingTitle, offerAmount, currency, offerId } = params;
    const message = `"${listingTitle}" ilanına verdiğiniz ${offerAmount.toLocaleString('tr-TR')} ${currency} teklifiniz kabul edildi.`;
    const actionUrl = `/dashboard/buyer/offers/${offerId}`;
    await createNotification({
        userId: buyerId,
        type: NotificationType.OFFER_ACCEPTED,
        title: NOTIFICATION_TITLES[NotificationType.OFFER_ACCEPTED],
        message,
        actionUrl,
    });
    await sendEmailNotification({
        to: buyerEmail,
        subject: `Antre - ${NOTIFICATION_TITLES[NotificationType.OFFER_ACCEPTED]}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #10B981;">${NOTIFICATION_TITLES[NotificationType.OFFER_ACCEPTED]}</h2>
        <p>Merhaba,</p>
        <p>${message}</p>
        <p>Tebrikler! İşlem sürecine başlamak için bir sonraki adımları inceleyin.</p>
        <p>
          <a href="${process.env.FRONTEND_URL}${actionUrl}" 
             style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Detayları Görüntüle
          </a>
        </p>
      </div>
    `,
    });
}
/**
 * Notify buyer when their offer is rejected
 */
async function notifyOfferRejected(params) {
    const { buyerId, buyerEmail, listingTitle, offerId } = params;
    const message = `"${listingTitle}" ilanına verdiğiniz teklif maalesef reddedildi.`;
    const actionUrl = `/dashboard/buyer/offers/${offerId}`;
    await createNotification({
        userId: buyerId,
        type: NotificationType.OFFER_REJECTED,
        title: NOTIFICATION_TITLES[NotificationType.OFFER_REJECTED],
        message,
        actionUrl,
    });
    await sendEmailNotification({
        to: buyerEmail,
        subject: `Antre - ${NOTIFICATION_TITLES[NotificationType.OFFER_REJECTED]}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #EF4444;">${NOTIFICATION_TITLES[NotificationType.OFFER_REJECTED]}</h2>
        <p>Merhaba,</p>
        <p>${message}</p>
        <p>Diğer fırsatları keşfetmek için ilanlarımızı inceleyebilirsiniz.</p>
        <p>
          <a href="${process.env.FRONTEND_URL}/listings" 
             style="background-color: #111827; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            İlanları Keşfet
          </a>
        </p>
      </div>
    `,
    });
}
/**
 * Notify user when KYC status changes
 */
async function notifyKycStatusChange(params) {
    const { userId, userEmail, status, notes } = params;
    let message = '';
    let actionUrl = '/dashboard/kyc';
    switch (status) {
        case types_1.KycStatus.APPROVED:
            message = 'KYC doğrulamanız başarıyla tamamlandı. Artık tüm özellikleri kullanabilirsiniz.';
            break;
        case types_1.KycStatus.REJECTED:
            message = `KYC doğrulamanız reddedildi.${notes ? ` Sebep: ${notes}` : ''} Lütfen bilgilerinizi kontrol edip tekrar deneyin.`;
            break;
        case types_1.KycStatus.IN_REVIEW:
            message = 'KYC başvurunuz inceleniyor. Sonuç en kısa sürede bildirilecektir.';
            break;
        default:
            return; // Don't notify for other statuses
    }
    await createNotification({
        userId,
        type: NotificationType.KYC_STATUS_CHANGE,
        title: NOTIFICATION_TITLES[NotificationType.KYC_STATUS_CHANGE],
        message,
        actionUrl,
    });
    await sendEmailNotification({
        to: userEmail,
        subject: `Antre - ${NOTIFICATION_TITLES[NotificationType.KYC_STATUS_CHANGE]}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #111827;">${NOTIFICATION_TITLES[NotificationType.KYC_STATUS_CHANGE]}</h2>
        <p>Merhaba,</p>
        <p>${message}</p>
        <p>
          <a href="${process.env.FRONTEND_URL}${actionUrl}" 
             style="background-color: #111827; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            KYC Durumunu Görüntüle
          </a>
        </p>
      </div>
    `,
    });
}
/**
 * Notify admins when new KYC is submitted
 */
async function notifyKycSubmitted(params) {
    const { adminIds, userName, userEmail, kycType } = params;
    const message = `${userName} (${userEmail}) tarafından yeni bir ${kycType === 'INDIVIDUAL' ? 'bireysel' : 'kurumsal'} KYC başvurusu yapıldı.`;
    const actionUrl = '/dashboard/admin/kyc';
    for (const adminId of adminIds) {
        await createNotification({
            userId: adminId,
            type: NotificationType.KYC_SUBMITTED,
            title: NOTIFICATION_TITLES[NotificationType.KYC_SUBMITTED],
            message,
            actionUrl,
        });
    }
}
/**
 * Notify user about payment completion
 */
async function notifyPaymentCompleted(params) {
    const { userId, userEmail, paymentType, amount, currency } = params;
    const typeLabel = paymentType === 'LISTING_FEE' ? 'İlan ücreti' : 'Başarı ücreti';
    const message = `${typeLabel} ödemeniz başarıyla tamamlandı. Tutar: ${amount.toLocaleString('tr-TR')} ${currency}`;
    await createNotification({
        userId,
        type: NotificationType.PAYMENT_COMPLETED,
        title: NOTIFICATION_TITLES[NotificationType.PAYMENT_COMPLETED],
        message,
        actionUrl: '/dashboard/seller/payments',
    });
    await sendEmailNotification({
        to: userEmail,
        subject: `Antre - ${NOTIFICATION_TITLES[NotificationType.PAYMENT_COMPLETED]}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #10B981;">${NOTIFICATION_TITLES[NotificationType.PAYMENT_COMPLETED]}</h2>
        <p>Merhaba,</p>
        <p>${message}</p>
        <p>Ödemeniz için teşekkür ederiz.</p>
      </div>
    `,
    });
}
/**
 * Notify user about payment failure
 */
async function notifyPaymentFailed(params) {
    const { userId, userEmail, paymentType, errorMessage } = params;
    const typeLabel = paymentType === 'LISTING_FEE' ? 'İlan ücreti' : 'Başarı ücreti';
    const message = `${typeLabel} ödemeniz başarısız oldu.${errorMessage ? ` Hata: ${errorMessage}` : ''} Lütfen tekrar deneyin veya destek ile iletişime geçin.`;
    await createNotification({
        userId,
        type: NotificationType.PAYMENT_FAILED,
        title: NOTIFICATION_TITLES[NotificationType.PAYMENT_FAILED],
        message,
        actionUrl: '/dashboard/seller/payments',
    });
    await sendEmailNotification({
        to: userEmail,
        subject: `Antre - ${NOTIFICATION_TITLES[NotificationType.PAYMENT_FAILED]}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #EF4444;">${NOTIFICATION_TITLES[NotificationType.PAYMENT_FAILED]}</h2>
        <p>Merhaba,</p>
        <p>${message}</p>
        <p>Sorun yaşamaya devam ederseniz destek ekibimizle iletişime geçebilirsiniz.</p>
      </div>
    `,
    });
}
/**
 * Notify seller when listing is approved
 */
async function notifyListingApproved(params) {
    const { sellerId, sellerEmail, listingTitle, listingSlug } = params;
    const message = `"${listingTitle}" ilanınız onaylandı ve yayınlandı.`;
    const actionUrl = `/listings/${listingSlug}`;
    await createNotification({
        userId: sellerId,
        type: NotificationType.LISTING_APPROVED,
        title: NOTIFICATION_TITLES[NotificationType.LISTING_APPROVED],
        message,
        actionUrl,
    });
    await sendEmailNotification({
        to: sellerEmail,
        subject: `Antre - ${NOTIFICATION_TITLES[NotificationType.LISTING_APPROVED]}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #10B981;">${NOTIFICATION_TITLES[NotificationType.LISTING_APPROVED]}</h2>
        <p>Merhaba,</p>
        <p>${message}</p>
        <p>İlanınız artık potansiyel alıcılar tarafından görüntülenebilir.</p>
        <p>
          <a href="${process.env.FRONTEND_URL}${actionUrl}" 
             style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            İlanı Görüntüle
          </a>
        </p>
      </div>
    `,
    });
}
/**
 * Notify seller when listing is rejected
 */
async function notifyListingRejected(params) {
    const { sellerId, sellerEmail, listingTitle, adminNotes } = params;
    const message = `"${listingTitle}" ilanınız reddedildi.${adminNotes ? ` Sebep: ${adminNotes}` : ''} Lütfen düzeltmeleri yapıp tekrar gönderin.`;
    await createNotification({
        userId: sellerId,
        type: NotificationType.LISTING_REJECTED,
        title: NOTIFICATION_TITLES[NotificationType.LISTING_REJECTED],
        message,
        actionUrl: '/dashboard/seller/listings',
    });
    await sendEmailNotification({
        to: sellerEmail,
        subject: `Antre - ${NOTIFICATION_TITLES[NotificationType.LISTING_REJECTED]}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #EF4444;">${NOTIFICATION_TITLES[NotificationType.LISTING_REJECTED]}</h2>
        <p>Merhaba,</p>
        <p>${message}</p>
        <p>Sorularınız için destek ekibimizle iletişime geçebilirsiniz.</p>
      </div>
    `,
    });
}
/**
 * Get unread notification count for user
 */
async function getUnreadCount(userId) {
    return prisma_1.prisma.notification.count({
        where: {
            userId,
            read: false,
        },
    });
}
/**
 * Get user notifications
 */
async function getUserNotifications(userId, limit = 20, offset = 0) {
    return prisma_1.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
    });
}
/**
 * Mark notification as read
 */
async function markAsRead(notificationId, userId) {
    return prisma_1.prisma.notification.updateMany({
        where: {
            id: notificationId,
            userId,
        },
        data: {
            read: true,
            readAt: new Date(),
        },
    });
}
/**
 * Mark all notifications as read
 */
async function markAllAsRead(userId) {
    return prisma_1.prisma.notification.updateMany({
        where: {
            userId,
            read: false,
        },
        data: {
            read: true,
            readAt: new Date(),
        },
    });
}
/**
 * Delete old notifications (for cleanup)
 */
async function deleteOldNotifications(days = 90) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    return prisma_1.prisma.notification.deleteMany({
        where: {
            read: true,
            createdAt: { lt: cutoffDate },
        },
    });
}
//# sourceMappingURL=notifications.js.map