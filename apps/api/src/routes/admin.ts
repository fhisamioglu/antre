import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { UserRole, ListingStatus, KycStatus, PaymentStatus } from '../types';

const router = Router();

/**
 * Middleware to prevent admins from modifying their own account.
 * This prevents privilege escalation where an admin could lock themselves out
 * or change their own role.
 */
const preventSelfModification = (req: Request, res: Response, next: NextFunction) => {
  const targetUserId = req.params.id;
  const currentUserId = (req as AuthenticatedRequest).user?.userId;

  if (targetUserId === currentUserId) {
    return res.status(403).json({ error: 'Cannot modify your own account' });
  }

  next();
};

// Dashboard stats
router.get('/stats', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const [
    totalUsers,
    totalListings,
    pendingKyc,
    pendingListings,
    totalOffers,
    totalPayments,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.listing.count(),
    prisma.kycSubmission.count({ where: { status: KycStatus.PENDING } }),
    prisma.listing.count({ where: { status: ListingStatus.PENDING_REVIEW } }),
    prisma.offer.count(),
    prisma.payment.count({ where: { status: PaymentStatus.COMPLETED } }),
  ]);
  
  const recentUsers = await prisma.user.findMany({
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
  
  const recentListings = await prisma.listing.findMany({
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
router.get('/users', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req, res) => {
  const { page = '1', limit = '20', role, status } = req.query;
  
  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;
  
  const where: any = {};
  if (role) where.role = role;
  if (status) where.status = status;
  
  const [users, total] = await Promise.all([
    prisma.user.findMany({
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
    prisma.user.count({ where }),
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
router.patch('/users/:id/status', authenticate, requireRole(UserRole.ADMIN), preventSelfModification, asyncHandler(async (req: any, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  const user = await prisma.user.update({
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
router.get('/listings/pending', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req, res) => {
  const listings = await prisma.listing.findMany({
    where: { status: ListingStatus.PENDING_REVIEW },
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
router.post('/listings/:id/review', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req: any, res) => {
  const { id } = req.params;
  const { action, reason } = req.body; // action: 'approve' | 'reject'
  
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { status: true },
  });
  
  if (!listing) {
    return res.status(404).json({ error: 'Listing not found' });
  }
  
  if (listing.status !== ListingStatus.PENDING_REVIEW) {
    return res.status(400).json({ error: 'Listing is not pending review' });
  }
  
  const newStatus = action === 'approve' ? ListingStatus.ACTIVE : ListingStatus.REJECTED;
  
  const updated = await prisma.listing.update({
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
router.get('/listings', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req, res) => {
  const { page = '1', limit = '20', status } = req.query;
  
  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;
  
  const where: any = {};
  if (status) where.status = status;
  
  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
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
    prisma.listing.count({ where }),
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
router.patch('/listings/:id/feature', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req: any, res) => {
  const { id } = req.params;
  const { featured } = req.body;
  
  const listing = await prisma.listing.update({
    where: { id },
    data: { isFeatured: featured },
  });
  
  res.json({ listing });
}));

// Get all payments (admin view)
router.get('/payments', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req, res) => {
  const { page = '1', limit = '20', status, type } = req.query;
  
  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;
  
  const where: any = {};
  if (status) where.status = status;
  if (type) where.type = type;
  
  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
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
    prisma.payment.count({ where }),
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
router.get('/payments/stats', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req, res) => {
  const [
    totalRevenue,
    listingFees,
    successFees,
    completedPayments,
    pendingPayments,
    failedPayments,
  ] = await Promise.all([
    prisma.payment.aggregate({
      where: { status: PaymentStatus.COMPLETED },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.COMPLETED, type: 'LISTING_FEE' },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.COMPLETED, type: 'SUCCESS_FEE' },
      _sum: { amount: true },
    }),
    prisma.payment.count({ where: { status: PaymentStatus.COMPLETED } }),
    prisma.payment.count({ where: { status: PaymentStatus.PENDING } }),
    prisma.payment.count({ where: { status: PaymentStatus.FAILED } }),
  ]);
  
  // Get monthly revenue for the last 6 months
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  
  const monthlyRevenue = await prisma.payment.groupBy({
    by: ['createdAt'],
    where: {
      status: PaymentStatus.COMPLETED,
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

export { router as adminRouter };