"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offerRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const types_1 = require("../types");
const notifications_1 = require("../services/notifications");
const router = (0, express_1.Router)();
exports.offerRouter = router;
// Amount limits in dollars
const MIN_OFFER_AMOUNT = 1000;
const MAX_OFFER_AMOUNT = 100_000_000; // 100 million
const MAX_MESSAGE_LENGTH = 1000;
const createOfferSchema = zod_1.z.object({
    listingId: zod_1.z.string(),
    amount: zod_1.z.number()
        .positive({ message: 'Amount must be positive' })
        .min(MIN_OFFER_AMOUNT, { message: `Minimum offer amount is $${MIN_OFFER_AMOUNT.toLocaleString()}` })
        .max(MAX_OFFER_AMOUNT, { message: `Maximum offer amount is $${MAX_OFFER_AMOUNT.toLocaleString()}` }),
    currency: zod_1.z.string().default('USD'),
    terms: zod_1.z.string().max(MAX_MESSAGE_LENGTH, { message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters` }).optional(),
});
const updateOfferSchema = zod_1.z.object({
    status: zod_1.z.enum(['ACCEPTED', 'REJECTED']),
});
// Custom error class for controlled error responses
class OfferError extends Error {
    statusCode;
    constructor(message, statusCode) {
        super(message);
        this.name = 'OfferError';
        this.statusCode = statusCode;
    }
}
// Create offer (buyer only)
router.post('/', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.BUYER), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const data = createOfferSchema.parse(req.body);
        // KYC Check: Buyer must have APPROVED KYC status
        const buyer = await prisma_1.prisma.user.findUnique({
            where: { id: req.user.userId },
            select: { kycStatus: true },
        });
        if (!buyer || buyer.kycStatus !== types_1.KycStatus.APPROVED) {
            return res.status(403).json({
                error: 'KYC verification required',
                message: 'You must complete KYC verification before making an offer. Please visit your dashboard to complete verification.'
            });
        }
        // Use transaction to prevent race conditions
        const result = await prisma_1.prisma.$transaction(async (tx) => {
            // Check listing exists and is active
            const listing = await tx.listing.findUnique({
                where: { id: data.listingId },
                select: { status: true, sellerId: true },
            });
            if (!listing) {
                throw new OfferError('Listing not found', 404);
            }
            if (listing.status !== types_1.ListingStatus.ACTIVE) {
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
                        in: [types_1.OfferStatus.PENDING, types_1.OfferStatus.ACCEPTED],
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
                    status: types_1.OfferStatus.WITHDRAWN,
                },
            });
            let offer;
            if (withdrawnOffer) {
                // Reactivate withdrawn offer with new values
                offer = await tx.offer.update({
                    where: { id: withdrawnOffer.id },
                    data: {
                        status: types_1.OfferStatus.PENDING,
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
            }
            else {
                // Create new offer
                offer = await tx.offer.create({
                    data: {
                        listingId: data.listingId,
                        buyerId: req.user.userId,
                        amount: data.amount,
                        currency: data.currency,
                        terms: data.terms,
                        status: types_1.OfferStatus.PENDING,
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
            const seller = await prisma_1.prisma.user.findUnique({
                where: { id: listing.sellerId },
                select: { id: true, email: true },
            });
            if (seller) {
                await (0, notifications_1.notifyOfferReceived)({
                    sellerId: seller.id,
                    sellerEmail: seller.email,
                    listingTitle: offer.listing.title,
                    offerAmount: data.amount,
                    currency: data.currency,
                    offerId: offer.id,
                });
            }
        }
        catch (notifyError) {
            // Log but don't fail the request if notification fails
            console.error('Failed to send offer notification:', notifyError);
        }
        res.status(201).json({ offer });
    }
    catch (error) {
        // Handle controlled errors
        if (error instanceof OfferError) {
            return res.status(error.statusCode).json({ error: error.message });
        }
        // Re-throw other errors to be handled by error middleware
        throw error;
    }
}));
// Get offers for my listings (seller)
router.get('/received', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.SELLER), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const offers = await prisma_1.prisma.offer.findMany({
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
router.patch('/:id/respond', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.SELLER), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { status } = updateOfferSchema.parse(req.body);
    const offer = await prisma_1.prisma.offer.findUnique({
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
    if (offer.status !== types_1.OfferStatus.PENDING) {
        return res.status(400).json({ error: 'Offer already responded' });
    }
    const updatedOffer = await prisma_1.prisma.$transaction(async (tx) => {
        // Update offer status
        const updated = await tx.offer.update({
            where: { id },
            data: { status },
        });
        // If accepted, update listing status
        if (status === types_1.OfferStatus.ACCEPTED) {
            await tx.listing.update({
                where: { id: offer.listingId },
                data: { status: types_1.ListingStatus.UNDER_OFFER },
            });
            // Reject other offers
            await tx.offer.updateMany({
                where: {
                    listingId: offer.listingId,
                    id: { not: id },
                    status: types_1.OfferStatus.PENDING,
                },
                data: { status: types_1.OfferStatus.REJECTED },
            });
        }
        return updated;
    });
    // Notify buyer
    if (offer.buyer) {
        if (status === types_1.OfferStatus.ACCEPTED) {
            await (0, notifications_1.notifyOfferAccepted)({
                buyerId: offer.buyer.id,
                buyerEmail: offer.buyer.email,
                listingTitle: offer.listing.title,
                offerAmount: Number(offer.amount),
                currency: offer.currency,
                offerId: offer.id,
            });
        }
        else {
            await (0, notifications_1.notifyOfferRejected)({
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
router.delete('/:id', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.BUYER), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const offer = await prisma_1.prisma.offer.findUnique({
        where: { id },
        select: { buyerId: true, status: true },
    });
    if (!offer) {
        return res.status(404).json({ error: 'Offer not found' });
    }
    if (offer.buyerId !== req.user.userId) {
        return res.status(403).json({ error: 'Not authorized' });
    }
    if (offer.status !== types_1.OfferStatus.PENDING) {
        return res.status(400).json({ error: 'Cannot withdraw responded offer' });
    }
    await prisma_1.prisma.offer.update({
        where: { id },
        data: { status: types_1.OfferStatus.WITHDRAWN },
    });
    res.status(204).send();
}));
//# sourceMappingURL=offers.js.map