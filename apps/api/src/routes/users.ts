import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { ListingStatus } from '../types';

const router = Router();

const updateProfileSchema = z.object({
  firstName: z.string().min(2).optional(),
  lastName: z.string().min(2).optional(),
  phone: z.string().optional(),
  profile: z.record(z.any()).optional(),
});

// Get user profile
router.get('/profile', authenticate, asyncHandler(async (req: any, res) => {
  const user = await prisma.user.findUnique({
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
router.patch('/profile', authenticate, asyncHandler(async (req: any, res) => {
  const data = updateProfileSchema.parse(req.body);
  
  const user = await prisma.user.update({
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
router.get('/listings', authenticate, asyncHandler(async (req: any, res) => {
  const listings = await prisma.listing.findMany({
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
router.get('/offers', authenticate, asyncHandler(async (req: any, res) => {
  const offers = await prisma.offer.findMany({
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
router.get('/favorites', authenticate, asyncHandler(async (req: any, res) => {
  const favorites = await prisma.favorite.findMany({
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
router.post('/favorites/:listingId', authenticate, asyncHandler(async (req: any, res) => {
  const { listingId } = req.params;
  
  // Validate listing exists and is active
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { status: true },
  });
  
  if (!listing) {
    return res.status(404).json({ error: 'Listing not found' });
  }
  
  if (listing.status !== ListingStatus.ACTIVE) {
    return res.status(400).json({ error: 'Listing is not available' });
  }
  
  // Check if already favorited
  const existingFavorite = await prisma.favorite.findUnique({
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
  
  const favorite = await prisma.favorite.create({
    data: {
      userId: req.user.userId,
      listingId,
    },
  });
  
  res.status(201).json({ favorite });
}));

// Remove from favorites
router.delete('/favorites/:listingId', authenticate, asyncHandler(async (req: any, res) => {
  const { listingId } = req.params;
  
  await prisma.favorite.deleteMany({
    where: {
      userId: req.user.userId,
      listingId,
    },
  });
  
  res.status(204).send();
}));

export { router as userRouter };