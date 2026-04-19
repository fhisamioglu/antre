// Enums matching backend
export enum OfferStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  WITHDRAWN = 'WITHDRAWN',
  EXPIRED = 'EXPIRED',
}

export enum ListingStatus {
  DRAFT = 'DRAFT',
  PENDING_REVIEW = 'PENDING_REVIEW',
  ACTIVE = 'ACTIVE',
  UNDER_OFFER = 'UNDER_OFFER',
  SOLD = 'SOLD',
  DELISTED = 'DELISTED',
  REJECTED = 'REJECTED',
}

export enum KycStatus {
  NOT_STARTED = 'NOT_STARTED',
  PENDING = 'PENDING',
  IN_REVIEW = 'IN_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum UserRole {
  BUYER = 'BUYER',
  SELLER = 'SELLER',
  ADMIN = 'ADMIN',
}

// Interfaces
export interface Offer {
  id: string;
  listingId: string;
  buyerId: string;
  amount: number;
  currency: string;
  status: OfferStatus;
  terms?: string;
  ndaSigned: boolean;
  ndaSignedAt?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt?: string;
  listing?: {
    id: string;
    title: string;
    slug: string;
    askingPrice: number;
  };
  buyer?: {
    id: string;
    firstName: string;
    lastName: string;
    kycStatus: KycStatus;
  };
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  readAt?: string;
  actionUrl?: string;
  createdAt: string;
}

export interface NotificationResponse {
  notifications: Notification[];
  unreadCount: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
