"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.valuationRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const types_1 = require("../types");
const router = (0, express_1.Router)();
exports.valuationRouter = router;
const valuationInputSchema = zod_1.z.object({
    listingId: zod_1.z.string().optional(),
    mrr: zod_1.z.number().positive('MRR pozitif olmalıdır'),
    arr: zod_1.z.number().positive().optional(),
    growthRate: zod_1.z.number().min(-100).max(500, 'Büyüme oranı -100% ile 500% arasında olmalıdır'),
    churnRate: zod_1.z.number().min(0).max(100, 'Churn oranı 0% ile 100% arasında olmalıdır').optional(),
    profitMargin: zod_1.z.number().min(-50).max(100, 'Kar marjı -50% ile 100% arasında olmalıdır').optional(),
    industry: zod_1.z.string(),
    customerCount: zod_1.z.number().int().positive().optional(),
    activeUsers: zod_1.z.number().int().positive().optional(),
    cac: zod_1.z.number().positive().optional(), // Customer Acquisition Cost
    ltv: zod_1.z.number().positive().optional(), // Lifetime Value
    sessionId: zod_1.z.string().optional(), // For anonymous public valuations
});
// Get industry multipliers from database
async function getIndustryMultipliers() {
    const multipliers = await prisma_1.prisma.industryMultiplier.findMany();
    const map = {};
    for (const m of multipliers) {
        map[m.industry] = {
            low: Number(m.lowMultiple),
            median: Number(m.medianMultiple),
            high: Number(m.highMultiple),
            growthFactor: Number(m.growthFactor),
            profitFactor: Number(m.profitFactor),
        };
    }
    // Default values if database is empty
    if (Object.keys(map).length === 0) {
        return {
            'SaaS': { low: 3.0, median: 4.5, high: 8.0, growthFactor: 1.0, profitFactor: 1.0 },
            'E-commerce': { low: 1.5, median: 2.5, high: 4.0, growthFactor: 1.0, profitFactor: 1.0 },
            'Marketplace': { low: 2.5, median: 3.5, high: 6.0, growthFactor: 1.0, profitFactor: 1.0 },
            'Fintech': { low: 4.0, median: 5.0, high: 10.0, growthFactor: 1.0, profitFactor: 1.0 },
            'Healthtech': { low: 3.0, median: 4.0, high: 7.0, growthFactor: 1.0, profitFactor: 1.0 },
            'Edtech': { low: 2.0, median: 3.0, high: 5.0, growthFactor: 1.0, profitFactor: 1.0 },
            'Gaming': { low: 2.5, median: 3.5, high: 6.0, growthFactor: 1.0, profitFactor: 1.0 },
            'Mobile App': { low: 2.0, median: 3.0, high: 5.0, growthFactor: 1.0, profitFactor: 1.0 },
            'Content/Media': { low: 1.5, median: 2.5, high: 4.0, growthFactor: 1.0, profitFactor: 1.0 },
            'Agency/Services': { low: 1.0, median: 1.5, high: 2.5, growthFactor: 1.0, profitFactor: 1.0 },
            'AI/ML': { low: 4.0, median: 6.0, high: 12.0, growthFactor: 1.2, profitFactor: 1.1 },
            'Crypto/Web3': { low: 3.0, median: 4.5, high: 8.0, growthFactor: 1.1, profitFactor: 1.0 },
            'Other': { low: 1.5, median: 2.0, high: 3.5, growthFactor: 1.0, profitFactor: 1.0 },
        };
    }
    return map;
}
// Calculate confidence score based on data completeness
function calculateConfidence(inputs) {
    let score = 0.5;
    const factors = [];
    // Base score for having MRR
    if (inputs.mrr > 0) {
        score += 0.1;
        factors.push('Aylık tekrarlayan gelir (MRR) sağlandı');
    }
    // Growth rate impact
    if (inputs.growthRate !== undefined) {
        score += 0.1;
        factors.push('Büyüme oranı sağlandı');
    }
    // Churn rate impact
    if (inputs.churnRate !== undefined) {
        score += 0.1;
        factors.push('Müşteri kayıp oranı (churn) sağlandı');
    }
    // Profit margin impact
    if (inputs.profitMargin !== undefined) {
        score += 0.1;
        factors.push('Kar marjı sağlandı');
    }
    // Customer metrics
    if (inputs.customerCount !== undefined) {
        score += 0.05;
        factors.push('Müşteri sayısı sağlandı');
    }
    // Active users (especially for consumer products)
    if (inputs.activeUsers !== undefined) {
        score += 0.05;
        factors.push('Aktif kullanıcı sayısı sağlandı');
    }
    // Unit economics
    if (inputs.cac !== undefined && inputs.ltv !== undefined) {
        score += 0.1;
        const ltvCacRatio = inputs.ltv / inputs.cac;
        factors.push(`LTV/CAC oranı: ${ltvCacRatio.toFixed(2)}`);
    }
    // Cap at 0.95
    score = Math.min(score, 0.95);
    // Determine level
    let level;
    if (score >= 0.8)
        level = 'high';
    else if (score >= 0.6)
        level = 'medium';
    else
        level = 'low';
    return { score: Math.round(score * 100) / 100, level, factors };
}
// Sophisticated valuation calculation
async function calculateValuation(inputs) {
    const { mrr, growthRate, industry, profitMargin = 20, churnRate = 5, cac, ltv } = inputs;
    // Base ARR calculation
    const arr = inputs.arr || mrr * 12;
    // Get industry multipliers
    const multipliers = await getIndustryMultipliers();
    const industryData = multipliers[industry] || multipliers['Other'];
    // Start with median multiple
    let baseMultiple = industryData.median;
    // Growth adjustment (sigmoid function for smooth scaling)
    // Higher growth = higher multiple, but with diminishing returns
    const growthAdjustment = Math.tanh(growthRate / 50) * 0.5; // Max +/- 50% adjustment
    // Profit margin adjustment
    // 20% is baseline, each 10% deviation adjusts by 10%
    const profitAdjustment = ((profitMargin - 20) / 100) * 0.5;
    // Churn rate adjustment
    // 5% is baseline, lower churn increases multiple
    const churnAdjustment = ((5 - churnRate) / 100) * 0.3; // Max +/- 15% adjustment
    // Unit economics adjustment (LTV/CAC ratio)
    let unitEconomicsAdjustment = 0;
    if (cac && ltv) {
        const ltvCacRatio = ltv / cac;
        if (ltvCacRatio >= 3) {
            unitEconomicsAdjustment = Math.min((ltvCacRatio - 3) * 0.1, 0.2); // Max +20%
        }
        else if (ltvCacRatio < 1) {
            unitEconomicsAdjustment = -0.3; // Significant penalty for LTV < CAC
        }
        else {
            unitEconomicsAdjustment = (ltvCacRatio - 3) * 0.1; // Gradual penalty
        }
    }
    // Calculate final multiple
    const finalMultiple = baseMultiple * (1 + growthAdjustment + profitAdjustment + churnAdjustment + unitEconomicsAdjustment);
    // Calculate valuation range
    const lowValue = arr * industryData.low * 0.9; // Conservative low
    const estimatedValue = arr * finalMultiple;
    const highValue = arr * industryData.high * 1.1; // Optimistic high
    // Calculate confidence
    const confidence = calculateConfidence(inputs);
    // Generate industry comparison data
    const industryComparison = Object.entries(multipliers).map(([name, data]) => ({
        industry: name,
        low: data.low,
        median: data.median,
        high: data.high,
        isSelected: name === industry,
    }));
    return {
        estimatedValue: Math.round(estimatedValue),
        valuationRange: {
            low: Math.round(lowValue),
            high: Math.round(highValue),
        },
        arr: Math.round(arr),
        mrr: Math.round(mrr),
        multiple: Math.round(finalMultiple * 100) / 100,
        baseMultiple: industryData.median,
        adjustments: {
            growth: Math.round(growthAdjustment * 100) / 100,
            profit: Math.round(profitAdjustment * 100) / 100,
            churn: Math.round(churnAdjustment * 100) / 100,
            unitEconomics: Math.round(unitEconomicsAdjustment * 100) / 100,
        },
        method: 'multiple_based',
        confidence,
        industryComparison,
        timestamp: new Date().toISOString(),
    };
}
// Create valuation (anonymous or authenticated)
router.post('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const inputs = valuationInputSchema.parse(req.body);
    const result = await calculateValuation(inputs);
    // Save to database (for both anonymous and authenticated users)
    const valuation = await prisma_1.prisma.valuation.create({
        data: {
            listingId: inputs.listingId || null,
            userId: req.user?.userId || null,
            sessionId: inputs.sessionId || null,
            estimatedValue: result.estimatedValue,
            inputs: inputs,
            report: result,
            method: 'multiple_based',
            isPublic: !req.user,
        },
    });
    // If listingId provided, update listing's estimated value
    if (inputs.listingId) {
        await prisma_1.prisma.listing.update({
            where: { id: inputs.listingId },
            data: { estimatedValue: result.estimatedValue },
        });
    }
    res.status(201).json({
        valuation: {
            id: valuation.id,
            estimatedValue: result.estimatedValue,
            createdAt: valuation.createdAt,
        },
        result
    });
}));
// Get public valuation by ID (for share links)
router.get('/public/:id', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const valuation = await prisma_1.prisma.valuation.findUnique({
        where: { id },
    });
    if (!valuation) {
        return res.status(404).json({ error: 'Değerleme bulunamadı' });
    }
    // Only allow access to public valuations or if user owns it
    if (!valuation.isPublic && valuation.userId !== req.user?.userId) {
        return res.status(403).json({ error: 'Bu değerlemeye erişim izniniz yok' });
    }
    res.json({
        id: valuation.id,
        estimatedValue: valuation.estimatedValue,
        inputs: valuation.inputs,
        report: valuation.report,
        createdAt: valuation.createdAt,
    });
}));
// Get user's valuation history
router.get('/my-history', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const valuations = await prisma_1.prisma.valuation.findMany({
        where: { userId: req.user.userId },
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            estimatedValue: true,
            inputs: true,
            report: true,
            createdAt: true,
            listing: {
                select: {
                    id: true,
                    title: true,
                    slug: true,
                },
            },
        },
    });
    res.json({ valuations });
}));
// Get listing valuations
router.get('/listing/:listingId', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { listingId } = req.params;
    // Check if user owns the listing or is admin
    const listing = await prisma_1.prisma.listing.findUnique({
        where: { id: listingId },
        select: { sellerId: true },
    });
    if (!listing) {
        return res.status(404).json({ error: 'İlan bulunamadı' });
    }
    if (listing.sellerId !== req.user.userId && req.user.role !== types_1.UserRole.ADMIN) {
        return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
    }
    const valuations = await prisma_1.prisma.valuation.findMany({
        where: { listingId },
        orderBy: { createdAt: 'desc' },
    });
    res.json({ valuations });
}));
// Get industry multipliers
router.get('/multipliers', (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const multipliers = await prisma_1.prisma.industryMultiplier.findMany({
        orderBy: { industry: 'asc' },
    });
    // If no multipliers in DB, return defaults
    if (multipliers.length === 0) {
        const defaults = [
            { industry: 'SaaS', lowMultiple: 3.0, medianMultiple: 4.5, highMultiple: 8.0, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'E-commerce', lowMultiple: 1.5, medianMultiple: 2.5, highMultiple: 4.0, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'Marketplace', lowMultiple: 2.5, medianMultiple: 3.5, highMultiple: 6.0, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'Fintech', lowMultiple: 4.0, medianMultiple: 5.0, highMultiple: 10.0, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'Healthtech', lowMultiple: 3.0, medianMultiple: 4.0, highMultiple: 7.0, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'Edtech', lowMultiple: 2.0, medianMultiple: 3.0, highMultiple: 5.0, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'Gaming', lowMultiple: 2.5, medianMultiple: 3.5, highMultiple: 6.0, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'Mobile App', lowMultiple: 2.0, medianMultiple: 3.0, highMultiple: 5.0, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'Content/Media', lowMultiple: 1.5, medianMultiple: 2.5, highMultiple: 4.0, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'Agency/Services', lowMultiple: 1.0, medianMultiple: 1.5, highMultiple: 2.5, growthFactor: 1.0, profitFactor: 1.0 },
            { industry: 'AI/ML', lowMultiple: 4.0, medianMultiple: 6.0, highMultiple: 12.0, growthFactor: 1.2, profitFactor: 1.1 },
            { industry: 'Crypto/Web3', lowMultiple: 3.0, medianMultiple: 4.5, highMultiple: 8.0, growthFactor: 1.1, profitFactor: 1.0 },
            { industry: 'Other', lowMultiple: 1.5, medianMultiple: 2.0, highMultiple: 3.5, growthFactor: 1.0, profitFactor: 1.0 },
        ];
        return res.json({ multipliers: defaults });
    }
    res.json({ multipliers });
}));
// Get valuation statistics (admin only)
router.get('/stats', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const [totalValuations, publicValuations, avgEstimatedValue, topIndustries,] = await Promise.all([
        prisma_1.prisma.valuation.count(),
        prisma_1.prisma.valuation.count({ where: { isPublic: true } }),
        prisma_1.prisma.valuation.aggregate({
            _avg: { estimatedValue: true },
        }),
        prisma_1.prisma.$queryRaw `
      SELECT 
        (inputs->>'industry') as industry,
        COUNT(*) as count,
        AVG((estimatedValue)::float) as avg_value
      FROM valuations
      WHERE inputs->>'industry' IS NOT NULL
      GROUP BY inputs->>'industry'
      ORDER BY count DESC
      LIMIT 5
    `,
    ]);
    res.json({
        stats: {
            totalValuations,
            publicValuations,
            avgEstimatedValue: avgEstimatedValue._avg.estimatedValue || 0,
            topIndustries,
        },
    });
}));
// Admin: Update industry multiplier
router.patch('/multipliers/:id', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const updateSchema = zod_1.z.object({
        lowMultiple: zod_1.z.number().positive().optional(),
        medianMultiple: zod_1.z.number().positive().optional(),
        highMultiple: zod_1.z.number().positive().optional(),
        growthFactor: zod_1.z.number().positive().optional(),
        profitFactor: zod_1.z.number().positive().optional(),
    });
    const data = updateSchema.parse(req.body);
    const multiplier = await prisma_1.prisma.industryMultiplier.update({
        where: { id },
        data,
    });
    res.json({ multiplier });
}));
// Admin: Create industry multiplier
router.post('/multipliers', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const createSchema = zod_1.z.object({
        industry: zod_1.z.string().min(1),
        lowMultiple: zod_1.z.number().positive(),
        medianMultiple: zod_1.z.number().positive(),
        highMultiple: zod_1.z.number().positive(),
        growthFactor: zod_1.z.number().positive().default(1.0),
        profitFactor: zod_1.z.number().positive().default(1.0),
    });
    const data = createSchema.parse(req.body);
    const multiplier = await prisma_1.prisma.industryMultiplier.create({
        data: {
            industry: data.industry,
            lowMultiple: data.lowMultiple,
            medianMultiple: data.medianMultiple,
            highMultiple: data.highMultiple,
            growthFactor: data.growthFactor,
            profitFactor: data.profitFactor,
        },
    });
    res.status(201).json({ multiplier });
}));
// Admin: Delete industry multiplier
router.delete('/multipliers/:id', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    await prisma_1.prisma.industryMultiplier.delete({
        where: { id },
    });
    res.status(204).send();
}));
// Admin: Get all valuations with filters
router.get('/', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page = '1', limit = '20', industry, isPublic } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const where = {};
    if (isPublic !== undefined)
        where.isPublic = isPublic === 'true';
    const [valuations, total] = await Promise.all([
        prisma_1.prisma.valuation.findMany({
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
                    },
                },
            },
        }),
        prisma_1.prisma.valuation.count({ where }),
    ]);
    // Filter by industry if specified
    let filteredValuations = valuations;
    if (industry) {
        filteredValuations = valuations.filter((v) => v.inputs?.industry === industry);
    }
    res.json({
        valuations: filteredValuations,
        pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
        },
    });
}));
//# sourceMappingURL=valuations.js.map