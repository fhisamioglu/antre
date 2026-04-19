import { prisma } from '../lib/prisma';
import { UserRole, OfferStatus, KycStatus } from '../types';

// Notification types
export enum NotificationType {
  OFFER_RECEIVED = 'offer_received',
  OFFER_ACCEPTED = 'offer_accepted',
  OFFER_REJECTED = 'offer_rejected',
  OFFER_WITHDRAWN = 'offer_withdrawn',
  KYC_STATUS_CHANGE = 'kyc_status_change',
  KYC_SUBMITTED = 'kyc_submitted',
  PAYMENT_COMPLETED = 'payment_completed',
  PAYMENT_FAILED = 'payment_failed',
  LISTING_APPROVED = 'listing_approved',
  LISTING_REJECTED = 'listing_rejected',
  LISTING_PUBLISHED = 'listing_published',
  MESSAGE_RECEIVED = 'message_received',
}

// Notification titles in Turkish
const NOTIFICATION_TITLES: Record<NotificationType, string> = {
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

// Email notification interface
interface EmailNotificationParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

// In-app notification creation params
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
export async function createNotification(params: CreateNotificationParams) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
        actionUrl: params.actionUrl,
      },
    });

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    // Don't throw - notifications should not break main flow
    return null;
  }
}

/**
 * Send email notification (Resend integration ready)
 */
export async function sendEmailNotification(params: EmailNotificationParams): Promise<void> {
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
  } catch (error) {
    console.error('Error sending email notification:', error);
  }
}

/**
 * Notify seller when they receive an offer
 */
export async function notifyOfferReceived(params: {
  sellerId: string;
  sellerEmail: string;
  listingTitle: string;
  offerAmount: number;
  currency: string;
  offerId: string;
}) {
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
export async function notifyOfferAccepted(params: {
  buyerId: string;
  buyerEmail: string;
  listingTitle: string;
  offerAmount: number;
  currency: string;
  offerId: string;
}) {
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
export async function notifyOfferRejected(params: {
  buyerId: string;
  buyerEmail: string;
  listingTitle: string;
  offerId: string;
}) {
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
export async function notifyKycStatusChange(params: {
  userId: string;
  userEmail: string;
  status: KycStatus;
  notes?: string;
}) {
  const { userId, userEmail, status, notes } = params;

  let message = '';
  let actionUrl = '/dashboard/kyc';

  switch (status) {
    case KycStatus.APPROVED:
      message = 'KYC doğrulamanız başarıyla tamamlandı. Artık tüm özellikleri kullanabilirsiniz.';
      break;
    case KycStatus.REJECTED:
      message = `KYC doğrulamanız reddedildi.${notes ? ` Sebep: ${notes}` : ''} Lütfen bilgilerinizi kontrol edip tekrar deneyin.`;
      break;
    case KycStatus.IN_REVIEW:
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
export async function notifyKycSubmitted(params: {
  adminIds: string[];
  userName: string;
  userEmail: string;
  kycType: string;
}) {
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
export async function notifyPaymentCompleted(params: {
  userId: string;
  userEmail: string;
  paymentType: string;
  amount: number;
  currency: string;
}) {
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
export async function notifyPaymentFailed(params: {
  userId: string;
  userEmail: string;
  paymentType: string;
  errorMessage?: string;
}) {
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
export async function notifyListingApproved(params: {
  sellerId: string;
  sellerEmail: string;
  listingTitle: string;
  listingSlug: string;
}) {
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
export async function notifyListingRejected(params: {
  sellerId: string;
  sellerEmail: string;
  listingTitle: string;
  adminNotes?: string;
}) {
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
export async function getUnreadCount(userId: string): Promise<number> {
  return prisma.notification.count({
    where: {
      userId,
      read: false,
    },
  });
}

/**
 * Get user notifications
 */
export async function getUserNotifications(userId: string, limit = 20, offset = 0) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset,
  });
}

/**
 * Mark notification as read
 */
export async function markAsRead(notificationId: string, userId: string) {
  return prisma.notification.updateMany({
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
export async function markAllAsRead(userId: string) {
  return prisma.notification.updateMany({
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
export async function deleteOldNotifications(days = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);

  return prisma.notification.deleteMany({
    where: {
      read: true,
      createdAt: { lt: cutoffDate },
    },
  });
}
