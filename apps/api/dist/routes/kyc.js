"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DOCUMENT_TYPES = exports.kycRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const types_1 = require("../types");
const fileStorage_1 = require("../services/fileStorage");
const notifications_1 = require("../services/notifications");
const router = (0, express_1.Router)();
exports.kycRouter = router;
const kycSubmissionSchema = zod_1.z.object({
    type: zod_1.z.enum(['INDIVIDUAL', 'COMPANY']),
    // Individual fields
    identityNumber: zod_1.z.string().optional(),
    dateOfBirth: zod_1.z.string().datetime().optional(),
    nationality: zod_1.z.string().optional(),
    // Company fields
    companyName: zod_1.z.string().optional(),
    companyRegistration: zod_1.z.string().optional(),
    taxNumber: zod_1.z.string().optional(),
    // Address
    address: zod_1.z.string().min(10),
    city: zod_1.z.string(),
    country: zod_1.z.string().default('Türkiye'),
    postalCode: zod_1.z.string(),
    // Documents (URLs)
    documents: zod_1.z.record(zod_1.z.string()).optional(),
});
const kycReviewSchema = zod_1.z.object({
    status: zod_1.z.enum(['APPROVED', 'REJECTED']),
    notes: zod_1.z.string().optional(),
});
// Document type mapping
const DOCUMENT_TYPES = {
    'id-front': 'Kimlik Ön Yüzü',
    'id-back': 'Kimlik Arka Yüzü',
    'passport': 'Pasaport',
    'proof-of-address': 'İkametgah Belgesi',
    'company-registration': 'Şirket Ticaret Sicil Belgesi',
    'tax-certificate': 'Vergi Levhası',
    'signature-circular': 'İmza Sirküleri',
    'authorization-letter': 'Yetki Belgesi',
};
exports.DOCUMENT_TYPES = DOCUMENT_TYPES;
// Get my KYC status
router.get('/status', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const submission = await prisma_1.prisma.kycSubmission.findUnique({
        where: { userId: req.user.userId },
    });
    res.json({
        kycStatus: req.user.kycStatus,
        submission,
    });
}));
// Upload KYC documents
router.post('/upload', auth_1.authenticate, fileStorage_1.upload.array('documents', 5), fileStorage_1.validateFileUpload, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const files = req.files;
    const { documentType } = req.body;
    if (!documentType || !DOCUMENT_TYPES[documentType]) {
        // Delete uploaded files if document type is invalid
        files.forEach(file => (0, fileStorage_1.deleteFile)(file.filename));
        return res.status(400).json({ error: 'Geçersiz belge tipi' });
    }
    // Generate URLs for uploaded files
    const uploadedFiles = files.map(file => ({
        filename: file.filename,
        originalName: file.originalname,
        url: (0, fileStorage_1.getFileUrl)(file.filename),
        size: file.size,
        type: file.mimetype,
        documentType,
    }));
    res.json({
        message: 'Dosyalar başarıyla yüklendi',
        files: uploadedFiles,
    });
}));
// Delete uploaded document
router.delete('/upload/:filename', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { filename } = req.params;
    // Security check - only allow deleting files belonging to this user
    // In a real implementation, you'd track file ownership in the database
    if (!filename.startsWith('kyc-')) {
        return res.status(400).json({ error: 'Geçersiz dosya adı' });
    }
    try {
        (0, fileStorage_1.deleteFile)(filename);
        res.json({ message: 'Dosya silindi' });
    }
    catch (error) {
        res.status(500).json({ error: 'Dosya silinirken hata oluştu' });
    }
}));
// Submit KYC (for verification)
router.post('/submit', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const data = kycSubmissionSchema.parse(req.body);
    // Check if already approved
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { kycStatus: true },
    });
    if (user?.kycStatus === types_1.KycStatus.APPROVED) {
        return res.status(400).json({ error: 'KYC zaten onaylanmış' });
    }
    // Validate required documents based on type
    const requiredDocs = data.type === 'INDIVIDUAL'
        ? ['id-front', 'proof-of-address']
        : ['company-registration', 'tax-certificate', 'signature-circular'];
    const providedDocs = Object.keys(data.documents || {});
    const missingDocs = requiredDocs.filter(doc => !providedDocs.includes(doc));
    if (missingDocs.length > 0) {
        return res.status(400).json({
            error: 'Eksik belgeler',
            missingDocs: missingDocs.map(doc => DOCUMENT_TYPES[doc] || doc),
        });
    }
    // Upsert KYC submission
    const submission = await prisma_1.prisma.kycSubmission.upsert({
        where: { userId: req.user.userId },
        create: {
            ...data,
            userId: req.user.userId,
            status: types_1.KycStatus.PENDING,
            submittedAt: new Date(),
        },
        update: {
            ...data,
            status: types_1.KycStatus.PENDING,
            submittedAt: new Date(),
            reviewedAt: null,
            reviewerId: null,
            adminNotes: null,
        },
    });
    // Update user KYC status
    const submittingUser = await prisma_1.prisma.user.update({
        where: { id: req.user.userId },
        data: { kycStatus: types_1.KycStatus.PENDING },
        select: { firstName: true, lastName: true, email: true },
    });
    // Notify admins about new KYC submission
    const admins = await prisma_1.prisma.user.findMany({
        where: { role: types_1.UserRole.ADMIN },
        select: { id: true },
    });
    if (admins.length > 0 && submittingUser) {
        await (0, notifications_1.notifyKycSubmitted)({
            adminIds: admins.map((admin) => admin.id),
            userName: `${submittingUser.firstName} ${submittingUser.lastName}`,
            userEmail: submittingUser.email,
            kycType: data.type,
        });
    }
    res.status(201).json({ submission });
}));
// Admin: Get all KYC submissions
router.get('/admin/submissions', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { status, page = '1', limit = '20', search } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const where = {};
    if (status)
        where.status = status;
    // Add search functionality
    if (search) {
        where.OR = [
            { user: { email: { contains: search, mode: 'insensitive' } } },
            { user: { firstName: { contains: search, mode: 'insensitive' } } },
            { user: { lastName: { contains: search, mode: 'insensitive' } } },
            { companyName: { contains: search, mode: 'insensitive' } },
        ];
    }
    const [submissions, total] = await Promise.all([
        prisma_1.prisma.kycSubmission.findMany({
            where,
            skip,
            take: limitNum,
            orderBy: { submittedAt: 'desc' },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        role: true,
                    },
                },
            },
        }),
        prisma_1.prisma.kycSubmission.count({ where }),
    ]);
    res.json({
        submissions,
        pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
        },
    });
}));
// Admin: Get single KYC submission with details
router.get('/admin/submissions/:id', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const submission = await prisma_1.prisma.kycSubmission.findUnique({
        where: { id },
        include: {
            user: {
                select: {
                    id: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    role: true,
                    phone: true,
                    createdAt: true,
                },
            },
        },
    });
    if (!submission) {
        return res.status(404).json({ error: 'Başvuru bulunamadı' });
    }
    res.json({ submission });
}));
// Admin: Review KYC submission
router.post('/admin/:id/review', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { status, notes } = kycReviewSchema.parse(req.body);
    const submission = await prisma_1.prisma.kycSubmission.findUnique({
        where: { id },
        select: { userId: true, status: true },
    });
    if (!submission) {
        return res.status(404).json({ error: 'Başvuru bulunamadı' });
    }
    if (submission.status !== types_1.KycStatus.PENDING && submission.status !== types_1.KycStatus.IN_REVIEW) {
        return res.status(400).json({ error: 'Başvuru zaten incelenmiş' });
    }
    const [updatedSubmission] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.kycSubmission.update({
            where: { id },
            data: {
                status,
                adminNotes: notes,
                reviewedAt: new Date(),
                reviewerId: req.user.userId,
            },
        }),
        prisma_1.prisma.user.update({
            where: { id: submission.userId },
            data: { kycStatus: status },
        }),
    ]);
    // Notify user about KYC status change
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: submission.userId },
        select: { email: true },
    });
    if (user && (status === types_1.KycStatus.APPROVED || status === types_1.KycStatus.REJECTED)) {
        await (0, notifications_1.notifyKycStatusChange)({
            userId: submission.userId,
            userEmail: user.email,
            status: status,
            notes,
        });
    }
    res.json({ submission: updatedSubmission });
}));
// Admin: Update submission status to IN_REVIEW
router.patch('/admin/:id/start-review', auth_1.authenticate, (0, auth_1.requireRole)(types_1.UserRole.ADMIN), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const submission = await prisma_1.prisma.kycSubmission.findUnique({
        where: { id },
        select: { status: true },
    });
    if (!submission) {
        return res.status(404).json({ error: 'Başvuru bulunamadı' });
    }
    if (submission.status !== types_1.KycStatus.PENDING) {
        return res.status(400).json({ error: 'Sadece bekleyen başvurular incelenmeye alınabilir' });
    }
    const updatedSubmission = await prisma_1.prisma.kycSubmission.update({
        where: { id },
        data: { status: types_1.KycStatus.IN_REVIEW },
    });
    res.json({ submission: updatedSubmission });
}));
//# sourceMappingURL=kyc.js.map