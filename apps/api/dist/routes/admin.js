"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRouter = void 0;
const express_1 = require("express");
const prisma_1 = require("../lib/prisma");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const types_1 = require("../types");
const router = (0, express_1.Router)();
exports.adminRouter = router;
/**
 * Middleware to prevent admins from modifying their own account.
 * This prevents privilege escalation where an admin could lock themselves out
 * or change their own role.
 */
const preventSelfModification = (req, res, next) => {
    const targetUserId = req.params.id;
    const currentUserId = req.user?.userId;
    if (targetUserId === currentUserId) {
        return res.status(403).json({ error: 'Cannot modify your own account' });
    }
    next();
};
// Dashboard stats
router.get('/stats', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const [totalUsers, totalListings, pendingKyc, pendingListings, totalOffers, totalPayments,] = await Promise.all([
        prisma_1.prisma.user.count(),
        prisma_1.prisma.listing.count(),
        prisma_1.prisma.kycSubmission.count({ where: { status: types_1.KycStatus.PENDING } }),
        prisma_1.prisma.listing.count({ where: { status: types_1.ListingStatus.PENDING_REVIEW } }),
        prisma_1.prisma.offer.count(),
        prisma_1.prisma.payment.count({ where: { status: types_1.PaymentStatus.COMPLETED } }),
    ]);
    const recentUsers = await prisma_1.prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            createdAt: true,
        },
    });
    const recentListings = await prisma_1.prisma.listing.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            title: true,
            status: true,
            askingPrice: true,
            createdAt: true,
            seller: {
                select: {
                    firstName: true,
                    lastName: true,
                },
            },
        },
    });
    res.json({
        stats: {
            totalUsers,
            totalListings,
            pendingKyc,
            pendingListings,
            totalOffers,
            totalPayments,
        },
        recentUsers,
        recentListings,
    });
}));
// Get all users
router.get('/users', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = '1', limit = '20', role, status } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const where = {};
    if (role)
        where.role = role;
    if (status)
        where.status = status;
    const [users, total] = await Promise.all([
        prisma_1.prisma.user.findMany({
            where,
            skip,
            take: limitNum,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                status: true,
                kycStatus: true,
                createdAt: true,
                _count: {
                    select: { listings: true },
                },
            },
        }),
        prisma_1.prisma.user.count({ where }),
    ]);
    res.json({
        users,
        pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
        },
    });
}));
// Update user status
router.patch('/users/:id/status', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), preventSelfModification, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const user = await prisma_1.prisma.user.update({
        where: { id },
        data: { status },
        select: {
            id: true,
            email: true,
            status: true,
        },
    });
    res.json({ user });
}));
// Get pending listings
router.get('/listings/pending', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const listings = await prisma_1.prisma.listing.findMany({
        where: { status: types_1.ListingStatus.PENDING_REVIEW },
        orderBy: { createdAt: 'asc' },
        include: {
            seller: {
                select: {
                    id: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    kycStatus: true,
                },
            },
        },
    });
    res.json({ listings });
}));
// Review listing (approve/reject)
router.post('/listings/:id/review', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { action, reason } = req.body; // action: 'approve' | 'reject'
    const listing = await prisma_1.prisma.listing.findUnique({
        where: { id },
        select: { status: true },
    });
    if (!listing) {
        return res.status(404).json({ error: 'Listing not found' });
    }
    if (listing.status !== types_1.ListingStatus.PENDING_REVIEW) {
        return res.status(400).json({ error: 'Listing is not pending review' });
    }
    const newStatus = action === 'approve' ? types_1.ListingStatus.ACTIVE : types_1.ListingStatus.REJECTED;
    const updated = await prisma_1.prisma.listing.update({
        where: { id },
        data: {
            status: newStatus,
            publishedAt: action === 'approve' ? new Date() : null,
        },
    });
    // TODO: Notify seller
    res.json({ listing: updated });
}));
// Get all listings (admin view)
router.get('/listings', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = '1', limit = '20', status } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const where = {};
    if (status)
        where.status = status;
    const [listings, total] = await Promise.all([
        prisma_1.prisma.listing.findMany({
            where,
            skip,
            take: limitNum,
            orderBy: { createdAt: 'desc' },
            include: {
                seller: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                _count: {
                    select: { offers: true, favorites: true },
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
// Feature/unfeature listing
router.patch('/listings/:id/feature', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { featured } = req.body;
    const listing = await prisma_1.prisma.listing.update({
        where: { id },
        data: { isFeatured: featured },
    });
    res.json({ listing });
}));
// Get all payments (admin view)
router.get('/payments', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = '1', limit = '20', status, type } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const where = {};
    if (status)
        where.status = status;
    if (type)
        where.type = type;
    const [payments, total] = await Promise.all([
        prisma_1.prisma.payment.findMany({
            where,
            skip,
            take: limitNum,
            orderBy: { createdAt: 'desc' },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                listing: {
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                    },
                },
            },
        }),
        prisma_1.prisma.payment.count({ where }),
    ]);
    res.json({
        payments,
        pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
        },
    });
}));
// Get payment stats (admin)
router.get('/payments/stats', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const [totalRevenue, listingFees, successFees, completedPayments, pendingPayments, failedPayments,] = await Promise.all([
        prisma_1.prisma.payment.aggregate({
            where: { status: types_1.PaymentStatus.COMPLETED },
            _sum: { amount: true },
        }),
        prisma_1.prisma.payment.aggregate({
            where: { status: types_1.PaymentStatus.COMPLETED, type: 'LISTING_FEE' },
            _sum: { amount: true },
        }),
        prisma_1.prisma.payment.aggregate({
            where: { status: types_1.PaymentStatus.COMPLETED, type: 'SUCCESS_FEE' },
            _sum: { amount: true },
        }),
        prisma_1.prisma.payment.count({ where: { status: types_1.PaymentStatus.COMPLETED } }),
        prisma_1.prisma.payment.count({ where: { status: types_1.PaymentStatus.PENDING } }),
        prisma_1.prisma.payment.count({ where: { status: types_1.PaymentStatus.FAILED } }),
    ]);
    // Get monthly revenue for the last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyRevenue = await prisma_1.prisma.payment.groupBy({
        by: ['createdAt'],
        where: {
            status: types_1.PaymentStatus.COMPLETED,
            createdAt: { gte: sixMonthsAgo },
        },
        _sum: { amount: true },
    });
    res.json({
        stats: {
            totalRevenue: totalRevenue._sum.amount || 0,
            listingFees: listingFees._sum.amount || 0,
            successFees: successFees._sum.amount || 0,
            completedPayments,
            pendingPayments,
            failedPayments,
        },
        monthlyRevenue,
    });
}));
//# sourceMappingURL=admin.js.map