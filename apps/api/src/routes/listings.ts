import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { UserRole, ListingStatus } from '../types';

const router = Router();

// Whitelist for allowed sort fields to prevent NoSQL injection
const ALLOWED_SORT_FIELDS = ['createdAt', 'askingPrice', 'title', 'revenue', 'viewCount', 'publishedAt'];
const ALLOWED_SORT_ORDERS = ['asc', 'desc'];

const createListingSchema = z.object({
  title: z.string().min(5).max(200),
  description: z.string().min(50),
  shortDescription: z.string().max(500).optional(),
  askingPrice: z.number().positive(),
  industry: z.string(),
  subIndustry: z.string().optional(),
  location: z.string(),
  yearFounded: z.number().int().optional(),
  employeeCount: z.string().optional(),
  financials: z.record(z.any()).optional(),
  metrics: z.record(z.any()).optional(),
  techStack: z.array(z.string()).optional(),
  reasonForSelling: z.string().optional(),
  includedAssets: z.string().optional(),
});

const updateListingSchema = createListingSchema.partial();

// Get all listings (public)
router.get('/', asyncHandler(async (req, res) => {
  const {
    page = '1',
    limit = '12',
    industry,
    minPrice,
    maxPrice,
    location,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;
  
  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;
  
  // Validate sort parameters against whitelist to prevent NoSQL injection
  const validatedSortBy = ALLOWED_SORT_FIELDS.includes(sortBy as string) ? sortBy as string : 'createdAt';
  const validatedSortOrder = ALLOWED_SORT_ORDERS.includes(sortOrder as string) ? sortOrder as string : 'desc';
  
  const where: any = { status: ListingStatus.ACTIVE };
  
  if (industry) where.industry = industry;
  if (location) where.location = { contains: location as string, mode: 'insensitive' };
  if (minPrice || maxPrice) {
    where.askingPrice = {};
    if (minPrice) where.askingPrice.gte = parseFloat(minPrice as string);
    if (maxPrice) where.askingPrice.lte = parseFloat(maxPrice as string);
  }
  
  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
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

// Get single listing (public)
router.get('/:slug', asyncHandler(async (req, res) => {
  const { slug } = req.params;
  
  const listing = await prisma.listing.findUnique({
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
  await prisma.listing.update({
    where: { id: listing.id },
    data: { viewCount: { increment: 1 } },
  });
  
  res.json({ listing });
}));

// Create listing (seller only)
router.post('/', authenticate, requireRole(UserRole.SELLER), asyncHandler(async (req: any, res) => {
  const data = createListingSchema.parse(req.body);
  
  // Generate slug
  const baseSlug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const slug = `${baseSlug}-${Date.now().toString(36)}`;
  
  const listing = await prisma.listing.create({
    data: {
      ...data,
      slug,
      sellerId: req.user.userId,
      status: ListingStatus.DRAFT,
    },
  });
  
  res.status(201).json({ listing });
}));

// Update listing (owner only)
router.patch('/:id', authenticate, asyncHandler(async (req: any, res) => {
  const { id } = req.params;
  const data = updateListingSchema.parse(req.body);
  
  const existing = await prisma.listing.findUnique({
    where: { id },
    select: { sellerId: true, status: true },
  });
  
  if (!existing) {
    return res.status(404).json({ error: 'Listing not found' });
  }
  
  if (existing.sellerId !== req.user.userId && req.user.role !== UserRole.ADMIN) {
    return res.status(403).json({ error: 'Not authorized' });
  }
  
  // Cannot edit sold listings
  if (existing.status === ListingStatus.SOLD) {
    return res.status(400).json({ error: 'Cannot edit sold listing' });
  }
  
  const listing = await prisma.listing.update({
    where: { id },
    data,
  });
  
  res.json({ listing });
}));

// Submit for review
router.post('/:id/submit', authenticate, requireRole(UserRole.SELLER), asyncHandler(async (req: any, res) => {
  const { id } = req.params;
  
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { sellerId: true, status: true },
  });
  
  if (!listing) {
    return res.status(404).json({ error: 'Listing not found' });
  }
  
  if (listing.sellerId !== req.user.userId) {
    return res.status(403).json({ error: 'Not authorized' });
  }
  
  if (listing.status !== ListingStatus.DRAFT) {
    return res.status(400).json({ error: 'Listing must be in draft status' });
  }
  
  const updated = await prisma.listing.update({
    where: { id },
    data: { status: ListingStatus.PENDING_REVIEW },
  });
  
  res.json({ listing: updated });
}));

// Delete listing
router.delete('/:id', authenticate, asyncHandler(async (req: any, res) => {
  const { id } = req.params;
  
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: { sellerId: true, status: true },
  });
  
  if (!listing) {
    return res.status(404).json({ error: 'Listing not found' });
  }
  
  if (listing.sellerId !== req.user.userId && req.user.role !== UserRole.ADMIN) {
    return res.status(403).json({ error: 'Not authorized' });
  }
  
  await prisma.listing.delete({ where: { id } });
  
  res.status(204).send();
}));

export { router as listingRouter };