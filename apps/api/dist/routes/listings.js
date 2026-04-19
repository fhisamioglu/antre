"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listingRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const types_1 = require("../types");
const router = (0, express_1.Router)();
exports.listingRouter = router;
// Whitelist for allowed sort fields to prevent NoSQL injection
const ALLOWED_SORT_FIELDS = ['createdAt', 'askingPrice', 'title', 'revenue', 'viewCount', 'publishedAt'];
const ALLOWED_SORT_ORDERS = ['asc', 'desc'];
const createListingSchema = zod_1.z.object({
    title: zod_1.z.string().min(5).max(200),
    description: zod_1.z.string().min(50),
    shortDescription: zod_1.z.string().max(500).optional(),
    askingPrice: zod_1.z.number().positive(),
    industry: zod_1.z.string(),
    subIndustry: zod_1.z.string().optional(),
    location: zod_1.z.string(),
    yearFounded: zod_1.z.number().int().optional(),
    employeeCount: zod_1.z.string().optional(),
    financials: zod_1.z.record(zod_1.z.any()).optional(),
    metrics: zod_1.z.record(zod_1.z.any()).optional(),
    techStack: zod_1.z.array(zod_1.z.string()).optional(),
    reasonForSelling: zod_1.z.string().optional(),
    includedAssets: zod_1.z.string().optional(),
});
const updateListingSchema = createListingSchema.partial();
// Get all listings (public)
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = '1', limit = '12', industry, minPrice, maxPrice, location, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    // Validate sort parameters against whitelist to prevent NoSQL injection
    const validatedSortBy = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
    const validatedSortOrder = ALLOWED_SORT_ORDERS.includes(sortOrder) ? sortOrder : 'desc';
    const where = { status: types_1.ListingStatus.ACTIVE };
    if (industry)
        where.industry = industry;
    if (location)
        where.location = { contains: location, mode: 'insensitive' };
    if (minPrice || maxPrice) {
        where.askingPrice = {};
        if (minPrice)
            where.askingPrice.gte = parseFloat(minPrice);
        if (maxPrice)
            where.askingPrice.lte = parseFloat(maxPrice);
    }
    const [listings, total] = await Promise.all([
        prisma_1.prisma.listing.findMany({
            where,
            skip,
            take: limitNum,
            orderBy: { [validatedSortBy]: validatedSortOrder },
            select: {
                id: true,
                title: true,
                slug: true,
                shortDescription: true,
                askingPrice: true,
                estimatedValue: true,
                industry: true,
                location: true,
                yearFounded: true,
                employeeCount: true,
                status: true,
                publishedAt: true,
                createdAt: true,
                seller: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                _count: {
                    select: { favorites: true },
                },
            },
        }),
        prisma_1.prisma.listing.count({ where }),
    ]);
    res.json({
        listings,
        pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
        },
    });
}));
// Get single listing (public)
router.get('/:slug', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { slug } = req.params;
    const listing = await prisma_1.prisma.listing.findUnique({
        where: { slug },
        include: {
            seller: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    kycStatus: true,
                },
            },
            valuations: {
                orderBy: { createdAt: 'desc' },
                take: 1,
            },
        },
    });
    if (!listing) {
        return res.status(404).json({ error: 'Listing not found' });
    }
    // Increment view count
    await prisma_1.prisma.listing.update({
        where: { id: listing.id },
        data: { viewCount: { increment: 1 } },
    });
    res.json({ listing });
}));
// Create listing (seller only)
router.post('/', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.SELLER), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const data = createListingSchema.parse(req.body);
    // Generate slug
    const baseSlug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const slug = `${baseSlug}-${Date.now().toString(36)}`;
    const listing = await prisma_1.prisma.listing.create({
        data: {
            ...data,
            slug,
            sellerId: req.user.userId,
            status: types_1.ListingStatus.DRAFT,
        },
    });
    res.status(201).json({ listing });
}));
// Update listing (owner only)
router.patch('/:id', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const data = updateListingSchema.parse(req.body);
    const existing = await prisma_1.prisma.listing.findUnique({
        where: { id },
        select: { sellerId: true, status: true },
    });
    if (!existing) {
        return res.status(404).json({ error: 'Listing not found' });
    }
    if (existing.sellerId !== req.user.userId && req.user.role !== types_1.UserRole.ADMIN) {
        return res.status(403).json({ error: 'Not authorized' });
    }
    // Cannot edit sold listings
    if (existing.status === types_1.ListingStatus.SOLD) {
        return res.status(400).json({ error: 'Cannot edit sold listing' });
    }
    const listing = await prisma_1.prisma.listing.update({
        where: { id },
        data,
    });
    res.json({ listing });
}));
// Submit for review
router.post('/:id/submit', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.SELLER), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const listing = await prisma_1.prisma.listing.findUnique({
        where: { id },
        select: { sellerId: true, status: true },
    });
    if (!listing) {
        return res.status(404).json({ error: 'Listing not found' });
    }
    if (listing.sellerId !== req.user.userId) {
        return res.status(403).json({ error: 'Not authorized' });
    }
    if (listing.status !== types_1.ListingStatus.DRAFT) {
        return res.status(400).json({ error: 'Listing must be in draft status' });
    }
    const updated = await prisma_1.prisma.listing.update({
        where: { id },
        data: { status: types_1.ListingStatus.PENDING_REVIEW },
    });
    res.json({ listing: updated });
}));
// Delete listing
router.delete('/:id', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const listing = await prisma_1.prisma.listing.findUnique({
        where: { id },
        select: { sellerId: true, status: true },
    });
    if (!listing) {
        return res.status(404).json({ error: 'Listing not found' });
    }
    if (listing.sellerId !== req.user.userId && req.user.role !== types_1.UserRole.ADMIN) {
        return res.status(403).json({ error: 'Not authorized' });
    }
    await prisma_1.prisma.listing.delete({ where: { id } });
    res.status(204).send();
}));
//# sourceMappingURL=listings.js.map