import { Router, Response } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole } from '../middleware/auth';
import { UserRole, OfferStatus, ListingStatus, KycStatus } from '../types';
import { notifyOfferReceived, notifyOfferAccepted, notifyOfferRejected } from '../services/notifications';

const router = Router();

// Amount limits in dollars
const MIN_OFFER_AMOUNT = 1000;
const MAX_OFFER_AMOUNT = 100_000_000; // 100 million
const MAX_MESSAGE_LENGTH = 1000;

const createOfferSchema = z.object({
  listingId: z.string(),
  amount: z.number()
    .positive({ message: 'Amount must be positive' })
    .min(MIN_OFFER_AMOUNT, { message: `Minimum offer amount is $${MIN_OFFER_AMOUNT.toLocaleString()}` })
    .max(MAX_OFFER_AMOUNT, { message: `Maximum offer amount is $${MAX_OFFER_AMOUNT.toLocaleString()}` }),
  currency: z.string().default('USD'),
  terms: z.string().max(MAX_MESSAGE_LENGTH, { message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters` }).optional(),
});

const updateOfferSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED']),
});

// Custom error class for controlled error responses
class OfferError extends Error {
  statusCode: number;
  
  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'OfferError';
    this.statusCode = statusCode;
  }
}

// Create offer (buyer only)
router.post('/', authenticate, requireRole(UserRole.BUYER), asyncHandler(async (req: any, res: Response) => {
  try {
    const data = createOfferSchema.parse(req.body);
    
    // KYC Check: Buyer must have APPROVED KYC status
    const buyer = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { kycStatus: true },
    });
    
    if (!buyer || buyer.kycStatus !== KycStatus.APPROVED) {
      return res.status(403).json({ 
        error: 'KYC verification required', 
        message: 'You must complete KYC verification before making an offer. Please visit your dashboard to complete verification.'
      });
    }
    
    // Use transaction to prevent race conditions
    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // Check listing exists and is active
      const listing = await tx.listing.findUnique({
        where: { id: data.listingId },
        select: { status: true, sellerId: true },
      });
      
      if (!listing) {
        throw new OfferError('Listing not found', 404);
      }
      
      if (listing.status !== ListingStatus.ACTIVE) {
        throw new OfferError('Listing is not available', 400);
      }
      
      if (listing.sellerId === req.user.userId) {
        throw new OfferError('Cannot make offer on own listing', 400);
      }
      
      // Check for existing active offer using findFirst within transaction
      const existingOffer = await tx.offer.findFirst({
        where: {
          listingId: data.listingId,
          buyerId: req.user.userId,
          status: {
            in: [OfferStatus.PENDING, OfferStatus.ACCEPTED],
          },
        },
      });
      
      if (existingOffer) {
        throw new OfferError('Offer already exists for this listing', 400);
      }
      
      // Check for withdrawn offer that can be reactivated
      const withdrawnOffer = await tx.offer.findFirst({
        where: {
          listingId: data.listingId,
          buyerId: req.user.userId,
          status: OfferStatus.WITHDRAWN,
        },
      });
      
      let offer;
      
      if (withdrawnOffer) {
        // Reactivate withdrawn offer with new values
        offer = await tx.offer.update({
          where: { id: withdrawnOffer.id },
          data: {
            status: OfferStatus.PENDING,
            amount: data.amount,
            currency: data.currency,
            terms: data.terms,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          },
          include: {
            listing: {
              select: {
                title: true,
                slug: true,
                sellerId: true,
              },
            },
          },
        });
      } else {
        // Create new offer
        offer = await tx.offer.create({
          data: {
            listingId: data.listingId,
            buyerId: req.user.userId,
            amount: data.amount,
            currency: data.currency,
            terms: data.terms,
            status: OfferStatus.PENDING,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          },
          include: {
            listing: {
              select: {
                title: true,
                slug: true,
                sellerId: true,
              },
            },
          },
        });
      }
      
      return { offer, listing };
    });
    
    const { offer, listing } = result;
    
    // Notify seller (outside transaction for better performance)
    try {
      const seller = await prisma.user.findUnique({
        where: { id: listing.sellerId },
        select: { id: true, email: true },
      });
      
      if (seller) {
        await notifyOfferReceived({
          sellerId: seller.id,
          sellerEmail: seller.email,
          listingTitle: offer.listing.title,
          offerAmount: data.amount,
          currency: data.currency,
          offerId: offer.id,
        });
      }
    } catch (notifyError) {
      // Log but don't fail the request if notification fails
      console.error('Failed to send offer notification:', notifyError);
    }
    
    res.status(201).json({ offer });
  } catch (error) {
    // Handle controlled errors
    if (error instanceof OfferError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    // Re-throw other errors to be handled by error middleware
    throw error;
  }
}));

// Get offers for my listings (seller)
router.get('/received', authenticate, requireRole(UserRole.SELLER), asyncHandler(async (req: any, res: Response) => {
  const offers = await prisma.offer.findMany({
    where: {
      listing: {
        sellerId: req.user.userId,
      },
    },
    orderBy: { createdAt: 'desc' },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          slug: true,
        },
      },
      buyer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          kycStatus: true,
        },
      },
    },
  });
  
  res.json({ offers });
}));

// Respond to offer (accept/reject)
router.patch('/:id/respond', authenticate, requireRole(UserRole.SELLER), asyncHandler(async (req: any, res: Response) => {
  const { id } = req.params;
  const { status } = updateOfferSchema.parse(req.body);
  
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: {
      listing: {
        select: { sellerId: true, title: true },
      },
      buyer: {
        select: { id: true, email: true },
      },
    },
  });
  
  if (!offer) {
    return res.status(404).json({ error: 'Offer not found' });
  }
  
  if (offer.listing.sellerId !== req.user.userId) {
    return res.status(403).json({ error: 'Not authorized' });
  }
  
  if (offer.status !== OfferStatus.PENDING) {
    return res.status(400).json({ error: 'Offer already responded' });
  }
  
  const updatedOffer = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    // Update offer status
    const updated = await tx.offer.update({
      where: { id },
      data: { status },
    });
    
    // If accepted, update listing status
    if (status === OfferStatus.ACCEPTED) {
      await tx.listing.update({
        where: { id: offer.listingId },
        data: { status: ListingStatus.UNDER_OFFER },
      });
      
      // Reject other offers
      await tx.offer.updateMany({
        where: {
          listingId: offer.listingId,
          id: { not: id },
          status: OfferStatus.PENDING,
        },
        data: { status: OfferStatus.REJECTED },
      });
    }
    
    return updated;
  });
  
  // Notify buyer
  if (offer.buyer) {
    if (status === OfferStatus.ACCEPTED) {
      await notifyOfferAccepted({
        buyerId: offer.buyer.id,
        buyerEmail: offer.buyer.email,
        listingTitle: offer.listing.title,
        offerAmount: Number(offer.amount),
        currency: offer.currency,
        offerId: offer.id,
      });
    } else {
      await notifyOfferRejected({
        buyerId: offer.buyer.id,
        buyerEmail: offer.buyer.email,
        listingTitle: offer.listing.title,
        offerId: offer.id,
      });
    }
  }
  
  res.json({ offer: updatedOffer });
}));

// Withdraw offer (buyer)
router.delete('/:id', authenticate, requireRole(UserRole.BUYER), asyncHandler(async (req: any, res: Response) => {
  const { id } = req.params;
  
  const offer = await prisma.offer.findUnique({
    where: { id },
    select: { buyerId: true, status: true },
  });
  
  if (!offer) {
    return res.status(404).json({ error: 'Offer not found' });
  }
  
  if (offer.buyerId !== req.user.userId) {
    return res.status(403).json({ error: 'Not authorized' });
  }
  
  if (offer.status !== OfferStatus.PENDING) {
    return res.status(400).json({ error: 'Cannot withdraw responded offer' });
  }
  
  await prisma.offer.update({
    where: { id },
    data: { status: OfferStatus.WITHDRAWN },
  });
  
  res.status(204).send();
}));

export { router as offerRouter };
