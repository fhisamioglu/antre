"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const types_1 = require("../types");
const router = (0, express_1.Router)();
exports.userRouter = router;
const updateProfileSchema = zod_1.z.object({
    firstName: zod_1.z.string().min(2).optional(),
    lastName: zod_1.z.string().min(2).optional(),
    phone: zod_1.z.string().optional(),
    profile: zod_1.z.record(zod_1.z.any()).optional(),
});
// Get user profile
router.get('/profile', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: req.user.userId },
        select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            role: true,
            status: true,
            kycStatus: true,
            profile: true,
            createdAt: true,
            kycSubmission: {
                select: {
                    status: true,
                    submittedAt: true,
                    reviewedAt: true,
                },
            },
        },
    });
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
}));
// Update profile
router.patch('/profile', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const data = updateProfileSchema.parse(req.body);
    const user = await prisma_1.prisma.user.update({
        where: { id: req.user.userId },
        data,
        select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            role: true,
            kycStatus: true,
            profile: true,
        },
    });
    res.json({ user });
}));
// Get user listings
router.get('/listings', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const listings = await prisma_1.prisma.listing.findMany({
        where: { sellerId: req.user.userId },
        orderBy: { createdAt: 'desc' },
        include: {
            _count: {
                select: { offers: true, favorites: true },
            },
        },
    });
    res.json({ listings });
}));
// Get user offers
router.get('/offers', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const offers = await prisma_1.prisma.offer.findMany({
        where: { buyerId: req.user.userId },
        orderBy: { createdAt: 'desc' },
        include: {
            listing: {
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    askingPrice: true,
                    status: true,
                },
            },
        },
    });
    res.json({ offers });
}));
// Get favorites
router.get('/favorites', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const favorites = await prisma_1.prisma.favorite.findMany({
        where: { userId: req.user.userId },
        include: {
            listing: {
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    askingPrice: true,
                    estimatedValue: true,
                    industry: true,
                    location: true,
                    status: true,
                },
            },
        },
        orderBy: { createdAt: 'desc' },
    });
    res.json({ favorites });
}));
// Add to favorites
router.post('/favorites/:listingId', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { listingId } = req.params;
    // Validate listing exists and is active
    const listing = await prisma_1.prisma.listing.findUnique({
        where: { id: listingId },
        select: { status: true },
    });
    if (!listing) {
        return res.status(404).json({ error: 'Listing not found' });
    }
    if (listing.status !== types_1.ListingStatus.ACTIVE) {
        return res.status(400).json({ error: 'Listing is not available' });
    }
    // Check if already favorited
    const existingFavorite = await prisma_1.prisma.favorite.findUnique({
        where: {
            userId_listingId: {
                userId: req.user.userId,
                listingId,
            },
        },
    });
    if (existingFavorite) {
        return res.status(400).json({ error: 'Listing already in favorites' });
    }
    const favorite = await prisma_1.prisma.favorite.create({
        data: {
            userId: req.user.userId,
            listingId,
        },
    });
    res.status(201).json({ favorite });
}));
// Remove from favorites
router.delete('/favorites/:listingId', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { listingId } = req.params;
    await prisma_1.prisma.favorite.deleteMany({
        where: {
            userId: req.user.userId,
            listingId,
        },
    });
    res.status(204).send();
}));
//# sourceMappingURL=users.js.map