import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { UserRole, KycStatus } from '../types';
import { upload, validateFileUpload, getFileUrl, deleteFile } from '../services/fileStorage';
import { notifyKycStatusChange, notifyKycSubmitted } from '../services/notifications';

const router = Router();

const kycSubmissionSchema = z.object({
  type: z.enum(['INDIVIDUAL', 'COMPANY']),
  
  // Individual fields
  identityNumber: z.string().optional(),
  dateOfBirth: z.string().datetime().optional(),
  nationality: z.string().optional(),
  
  // Company fields
  companyName: z.string().optional(),
  companyRegistration: z.string().optional(),
  taxNumber: z.string().optional(),
  
  // Address
  address: z.string().min(10),
  city: z.string(),
  country: z.string().default('Türkiye'),
  postalCode: z.string(),
  
  // Documents (URLs)
  documents: z.record(z.string()).optional(),
});

const kycReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  notes: z.string().optional(),
});

// Document type mapping
const DOCUMENT_TYPES: Record<string, string> = {
  'id-front': 'Kimlik Ön Yüzü',
  'id-back': 'Kimlik Arka Yüzü',
  'passport': 'Pasaport',
  'proof-of-address': 'İkametgah Belgesi',
  'company-registration': 'Şirket Ticaret Sicil Belgesi',
  'tax-certificate': 'Vergi Levhası',
  'signature-circular': 'İmza Sirküleri',
  'authorization-letter': 'Yetki Belgesi',
};

// Get my KYC status
router.get('/status', authenticate, asyncHandler(async (req: any, res) => {
  const submission = await prisma.kycSubmission.findUnique({
    where: { userId: req.user.userId },
  });
  
  res.json({
    kycStatus: req.user.kycStatus,
    submission,
  });
}));

// Upload KYC documents
router.post('/upload', 
  authenticate,
  upload.array('documents', 5),
  validateFileUpload,
  asyncHandler(async (req: any, res) => {
    const files = req.files as Express.Multer.File[];
    const { documentType } = req.body;
    
    if (!documentType || !DOCUMENT_TYPES[documentType]) {
      // Delete uploaded files if document type is invalid
      files.forEach(file => deleteFile(file.filename));
      return res.status(400).json({ error: 'Geçersiz belge tipi' });
    }
    
    // Generate URLs for uploaded files
    const uploadedFiles = files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      url: getFileUrl(file.filename),
      size: file.size,
      type: file.mimetype,
      documentType,
    }));
    
    res.json({
      message: 'Dosyalar başarıyla yüklendi',
      files: uploadedFiles,
    });
  })
);

// Delete uploaded document
router.delete('/upload/:filename', authenticate, asyncHandler(async (req: any, res) => {
  const { filename } = req.params;
  
  // Security check - only allow deleting files belonging to this user
  // In a real implementation, you'd track file ownership in the database
  if (!filename.startsWith('kyc-')) {
    return res.status(400).json({ error: 'Geçersiz dosya adı' });
  }
  
  try {
    deleteFile(filename);
    res.json({ message: 'Dosya silindi' });
  } catch (error) {
    res.status(500).json({ error: 'Dosya silinirken hata oluştu' });
  }
}));

// Submit KYC (for verification)
router.post('/submit', authenticate, asyncHandler(async (req: any, res) => {
  const data = kycSubmissionSchema.parse(req.body);
  
  // Check if already approved
  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: { kycStatus: true },
  });
  
  if (user?.kycStatus === KycStatus.APPROVED) {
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
  const submission = await prisma.kycSubmission.upsert({
    where: { userId: req.user.userId },
    create: {
      ...data,
      userId: req.user.userId,
      status: KycStatus.PENDING,
      submittedAt: new Date(),
    },
    update: {
      ...data,
      status: KycStatus.PENDING,
      submittedAt: new Date(),
      reviewedAt: null,
      reviewerId: null,
      adminNotes: null,
    },
  });
  
  // Update user KYC status
  const submittingUser = await prisma.user.update({
    where: { id: req.user.userId },
    data: { kycStatus: KycStatus.PENDING },
    select: { firstName: true, lastName: true, email: true },
  });
  
  // Notify admins about new KYC submission
  const admins = await prisma.user.findMany({
    where: { role: UserRole.ADMIN },
    select: { id: true },
  });
  
  if (admins.length > 0 && submittingUser) {
    await notifyKycSubmitted({
      adminIds: admins.map((admin: { id: string }) => admin.id),
      userName: `${submittingUser.firstName} ${submittingUser.lastName}`,
      userEmail: submittingUser.email,
      kycType: data.type,
    });
  }
  
  res.status(201).json({ submission });
}));

// Admin: Get all KYC submissions
router.get('/admin/submissions', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req, res) => {
  const { status, page = '1', limit = '20', search } = req.query;
  
  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;
  
  const where: any = {};
  if (status) where.status = status;
  
  // Add search functionality
  if (search) {
    where.OR = [
      { user: { email: { contains: search as string, mode: 'insensitive' } } },
      { user: { firstName: { contains: search as string, mode: 'insensitive' } } },
      { user: { lastName: { contains: search as string, mode: 'insensitive' } } },
      { companyName: { contains: search as string, mode: 'insensitive' } },
    ];
  }
  
  const [submissions, total] = await Promise.all([
    prisma.kycSubmission.findMany({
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
    prisma.kycSubmission.count({ where }),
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
router.get('/admin/submissions/:id', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req: any, res) => {
  const { id } = req.params;
  
  const submission = await prisma.kycSubmission.findUnique({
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
router.post('/admin/:id/review', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req: any, res) => {
  const { id } = req.params;
  const { status, notes } = kycReviewSchema.parse(req.body);
  
  const submission = await prisma.kycSubmission.findUnique({
    where: { id },
    select: { userId: true, status: true },
  });
  
  if (!submission) {
    return res.status(404).json({ error: 'Başvuru bulunamadı' });
  }
  
  if (submission.status !== KycStatus.PENDING && submission.status !== KycStatus.IN_REVIEW) {
    return res.status(400).json({ error: 'Başvuru zaten incelenmiş' });
  }
  
  const [updatedSubmission] = await prisma.$transaction([
    prisma.kycSubmission.update({
      where: { id },
      data: {
        status,
        adminNotes: notes,
        reviewedAt: new Date(),
        reviewerId: req.user.userId,
      },
    }),
    prisma.user.update({
      where: { id: submission.userId },
      data: { kycStatus: status },
    }),
  ]);
  
  // Notify user about KYC status change
  const user = await prisma.user.findUnique({
    where: { id: submission.userId },
    select: { email: true },
  });
  
  if (user && (status === KycStatus.APPROVED || status === KycStatus.REJECTED)) {
    await notifyKycStatusChange({
      userId: submission.userId,
      userEmail: user.email,
      status: status as KycStatus,
      notes,
    });
  }
  
  res.json({ submission: updatedSubmission });
}));

// Admin: Update submission status to IN_REVIEW
router.patch('/admin/:id/start-review', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req: any, res) => {
  const { id } = req.params;
  
  const submission = await prisma.kycSubmission.findUnique({
    where: { id },
    select: { status: true },
  });
  
  if (!submission) {
    return res.status(404).json({ error: 'Başvuru bulunamadı' });
  }
  
  if (submission.status !== KycStatus.PENDING) {
    return res.status(400).json({ error: 'Sadece bekleyen başvurular incelenmeye alınabilir' });
  }
  
  const updatedSubmission = await prisma.kycSubmission.update({
    where: { id },
    data: { status: KycStatus.IN_REVIEW },
  });
  
  res.json({ submission: updatedSubmission });
}));

export { router as kycRouter, DOCUMENT_TYPES };
