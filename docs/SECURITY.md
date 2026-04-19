# Antre Marketplace - Security Documentation

> **Version:** 1.0  
> **Last Updated:** 2026-04-19  
> **Classification:** Internal Security Documentation

---

## Table of Contents

1. [Project Security Summary](#1-project-security-summary)
2. [AI Coding Agent Security Risks](#2-ai-coding-agent-security-risks)
3. [Implemented Security Solutions](#3-implemented-security-solutions)
4. [Security Checklist](#4-security-checklist)
5. [AI Agent Security Prompt Templates](#5-ai-agent-security-prompt-templates)
6. [Ongoing Security Work](#6-ongoing-security-work)
7. [Security Contact Information](#7-security-contact-information)

---

## 1. Project Security Summary

### 1.1 Security Issues Analysis

This marketplace platform has undergone comprehensive security review identifying **38 security concerns** across various severity levels:

| Severity | Count | Description |
|----------|-------|-------------|
| **Critical** | 3 | Immediate security risks requiring urgent attention |
| **High** | 8 | Significant vulnerabilities that should be addressed soon |
| **Medium** | 15 | Moderate risks with potential security implications |
| **Low** | 12 | Minor concerns and best practice improvements |

### 1.2 Risk Distribution Chart

```
Critical  ███ 3 issues   (7.9%)
High      ████████ 8 issues   (21.1%)
Medium    ███████████████ 15 issues  (39.5%)
Low       ████████████ 12 issues  (31.6%)
          ───────────────────────────────
          Total: 38 security issues
```

### 1.3 AI Coding Agent Common Security Oversights

AI coding agents frequently overlook the following security aspects:

| Issue Category | Frequency | Impact Level |
|----------------|-----------|--------------|
| Non-null assertions (`!`) | High | Medium |
| Insufficient input validation | High | High |
| Race condition handling | Medium | High |
| Rate limiting omission | Medium | High |
| Audit logging neglect | High | Medium |
| Secure defaults missing | Medium | Medium |
| Defense in depth ignored | Low | High |

---

## 2. AI Coding Agent Security Risks

### 2.1 Non-null Assertion (`!`) Usage

**Risk Description:**  
AI agents often use TypeScript's non-null assertion operator (`!`) to silence type errors, which can lead to runtime failures when environment variables or optional values are actually null or undefined.

**Vulnerable Code (Before):**
```typescript
// ❌ DANGEROUS: Non-null assertion hides potential runtime errors
const token = jwt.sign(
  { userId: user.id, email: user.email, role: user.role },
  process.env.JWT_SECRET!, // Could be undefined!
  { expiresIn: '7d' }
);

// ❌ DANGEROUS: Multiple assertions without validation
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
});
```

**Secure Code (After):**
```typescript
// ✅ SECURE: Explicit validation before use
const getJWTSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
};

// ✅ SECURE: Environment validation at startup
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

if (!STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY environment variable is required');
}

if (!STRIPE_WEBHOOK_SECRET) {
  throw new Error('STRIPE_WEBHOOK_SECRET environment variable is required');
}

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});
```

**Prevention Strategy:**
- Implement strict environment variable validation at application startup
- Use helper functions that throw descriptive errors for missing configuration
- Configure ESLint with `@typescript-eslint/no-non-null-assertion` rule
- Add pre-deployment checks for required environment variables

---

### 2.2 Insufficient Input Validation

**Risk Description:**  
AI agents may generate endpoints that accept user input without proper validation, leading to injection attacks, data corruption, or unexpected behavior.

**Vulnerable Code (Before):**
```typescript
// ❌ DANGEROUS: No validation on query parameters
app.get('/api/listings', async (req, res) => {
  const { sortBy, sortOrder } = req.query;
  // Direct use of user input in database query
  const listings = await prisma.listing.findMany({
    orderBy: { [sortBy as string]: sortOrder as string }, // NoSQL injection risk!
  });
});

// ❌ DANGEROUS: Weak schema validation
const userInput = req.body;
if (userInput.email && userInput.password) {
  // Proceed without proper validation
}
```

**Secure Code (After):**
```typescript
// ✅ SECURE: Whitelist-based validation
const ALLOWED_SORT_FIELDS = ['createdAt', 'askingPrice', 'title', 'revenue', 'viewCount', 'publishedAt'];
const ALLOWED_SORT_ORDERS = ['asc', 'desc'];

app.get('/api/listings', async (req, res) => {
  const { sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
  
  // Validate against whitelist
  const validatedSortBy = ALLOWED_SORT_FIELDS.includes(sortBy as string) 
    ? sortBy as string 
    : 'createdAt';
  const validatedSortOrder = ALLOWED_SORT_ORDERS.includes(sortOrder as string) 
    ? sortOrder as string 
    : 'desc';
  
  const listings = await prisma.listing.findMany({
    orderBy: { [validatedSortBy]: validatedSortOrder },
  });
});

// ✅ SECURE: Comprehensive Zod validation
import { z } from 'zod';

const createListingSchema = z.object({
  title: z.string().min(5).max(200),
  description: z.string().min(50),
  askingPrice: z.number().positive(),
  industry: z.string(),
  yearFounded: z.number().int().optional(),
  financials: z.record(z.any()).optional(),
});

router.post('/', authenticate, async (req, res) => {
  const data = createListingSchema.parse(req.body); // Throws on invalid input
  // Safe to use validated data
});
```

**Prevention Strategy:**
- Use Zod for runtime type validation on all user inputs
- Implement whitelist-based validation for dynamic parameters (sort, filter)
- Validate numeric ranges and string lengths
- Sanitize all user-provided data before database operations

---

### 2.3 Race Condition Handling

**Risk Description:**  
AI agents often miss race conditions in concurrent operations, leading to duplicate records, inconsistent state, or financial errors.

**Vulnerable Code (Before):**
```typescript
// ❌ DANGEROUS: Check-then-act race condition
router.post('/create-payment', async (req, res) => {
  // Race condition: Two requests could pass this check simultaneously
  const existing = await prisma.payment.findFirst({
    where: { userId, listingId, status: 'PENDING' }
  });
  
  if (existing) {
    return res.status(400).json({ error: 'Payment already exists' });
  }
  
  // Another request might create payment here!
  const payment = await prisma.payment.create({ data: {...} });
});

// ❌ DANGEROUS: Multiple independent operations
router.post('/accept-offer', async (req, res) => {
  await tx.offer.update({ where: { id }, data: { status: 'ACCEPTED' } });
  // If this fails, offer is accepted but listing not updated!
  await tx.listing.update({ where: { id: listingId }, data: { status: 'SOLD' } });
});
```

**Secure Code (After):**
```typescript
// ✅ SECURE: Database transaction for atomicity
router.post('/create-payment', async (req, res) => {
  const result = await prisma.$transaction(async (tx) => {
    // Check within transaction - locked until commit
    const existing = await tx.payment.findFirst({
      where: { userId, listingId, status: 'PENDING' }
    });
    
    if (existing && existing.createdAt > fiveMinutesAgo) {
      throw new Error('Payment already in progress');
    }
    
    // Create within same transaction
    const payment = await tx.payment.create({ data: {...} });
    return payment;
  });
});

// ✅ SECURE: Full transaction with rollback
router.patch('/:id/respond', async (req, res) => {
  const updatedOffer = await prisma.$transaction(async (tx) => {
    // Update offer status
    const updated = await tx.offer.update({
      where: { id },
      data: { status },
    });
    
    // If accepted, update listing and reject other offers
    if (status === 'ACCEPTED') {
      await tx.listing.update({
        where: { id: offer.listingId },
        data: { status: 'UNDER_OFFER' },
      });
      
      await tx.offer.updateMany({
        where: {
          listingId: offer.listingId,
          id: { not: id },
          status: 'PENDING',
        },
        data: { status: 'REJECTED' },
      });
    }
    
    return updated;
  });
});
```

**Prevention Strategy:**
- Wrap related database operations in transactions
- Use database-level locking for critical operations
- Implement idempotency keys for payment operations
- Add unique constraints to prevent duplicate records

---

### 2.4 Rate Limiting Omission

**Risk Description:**  
AI agents often forget to implement rate limiting, leaving endpoints vulnerable to brute force attacks, resource exhaustion, and abuse.

**Vulnerable Code (Before):**
```typescript
// ❌ DANGEROUS: No rate limiting
app.post('/api/auth/login', async (req, res) => {
  // Can be brute-forced indefinitely
  const user = await authenticateUser(req.body);
});

app.post('/api/payments/create', async (req, res) => {
  // Could create unlimited payment intents
  const payment = await createPaymentIntent(req.body);
});
```

**Secure Code (After):**
```typescript
// ✅ SECURE: Tiered rate limiting strategy
import rateLimit from 'express-rate-limit';

// Key generator combining IP + user ID
const createKeyGenerator = (prefix: string) => {
  return (req: Request): string => {
    const userId = (req as any).user?.userId;
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    return userId ? `${prefix}:${ip}:${userId}` : `${prefix}:${ip}`;
  };
};

// Authentication: 20 attempts per 15 minutes
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    error: 'Too many authentication attempts, please try again after 15 minutes.',
  },
  skipSuccessfulRequests: true, // Don't penalize legitimate users
  keyGenerator: createKeyGenerator('auth'),
});

// Payments: 5 attempts per minute (strict)
export const paymentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: {
    error: 'Too many payment attempts. Please wait a minute before trying again.',
  },
  keyGenerator: createKeyGenerator('payment'),
});

// File uploads: 10 per hour
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: {
    error: 'Upload limit exceeded. You can upload up to 10 files per hour.',
  },
  keyGenerator: createKeyGenerator('upload'),
});

// Apply to routes
app.use('/api/auth/login', authLimiter);
app.use('/api/payments', paymentLimiter);
app.use('/api/kyc/upload', uploadLimiter);
```

**Prevention Strategy:**
- Implement tiered rate limiting based on endpoint sensitivity
- Use composite keys (IP + user ID) to prevent limit evasion
- Skip successful auth requests to avoid penalizing legitimate users
- Apply stricter limits to financial and authentication endpoints

---

### 2.5 Audit Logging Neglect

**Risk Description:**  
AI agents often skip implementing comprehensive audit logging, making security incident investigation and compliance difficult.

**Vulnerable Code (Before):**
```typescript
// ❌ DANGEROUS: No audit trail
router.patch('/:id/status', authenticate, requireRole('ADMIN'), async (req, res) => {
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { status: req.body.status },
  });
  res.json({ user });
});
```

**Secure Code (After):**
```typescript
// ✅ SECURE: Audit logging for sensitive operations
interface AuditLog {
  action: string;
  actorId: string;
  targetId: string;
  targetType: string;
  oldValue?: any;
  newValue?: any;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}

const auditLog = async (log: AuditLog) => {
  await prisma.auditLog.create({ data: log });
  // Also log to external SIEM in production
};

router.patch('/:id/status', authenticate, requireRole('ADMIN'), async (req, res) => {
  const targetUser = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: { status: true },
  });
  
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { status: req.body.status },
  });
  
  // Audit log the change
  await auditLog({
    action: 'USER_STATUS_CHANGE',
    actorId: req.user.userId,
    targetId: user.id,
    targetType: 'USER',
    oldValue: { status: targetUser?.status },
    newValue: { status: req.body.status },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'] || 'unknown',
    timestamp: new Date(),
  });
  
  res.json({ user });
});
```

**Prevention Strategy:**
- Log all authentication events (login, logout, failed attempts)
- Audit administrative actions with before/after values
- Include context (IP, user agent, timestamp) in all logs
- Store logs in tamper-resistant storage

---

### 2.6 Secure Defaults Missing

**Risk Description:**  
AI agents may use insecure default configurations that expose the application to attacks if not explicitly overridden.

**Vulnerable Code (Before):**
```typescript
// ❌ DANGEROUS: Insecure defaults
const cors = require('cors');
app.use(cors()); // Allows all origins!

app.use(express.json()); // No size limit

jwt.sign(payload, secret); // No algorithm specified

// ❌ DANGEROUS: Weak password hashing
const hashedPassword = await bcrypt.hash(password, 5); // Too few rounds
```

**Secure Code (After):**
```typescript
// ✅ SECURE: Explicit secure configuration
import helmet from 'helmet';

// Security headers
app.use(helmet());

// CORS with explicit origin
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// Body parsing with limits
app.use(express.json({ limit: '10mb' }));

// JWT with explicit algorithm
jwt.sign(payload, secret, {
  algorithm: 'HS256',
  expiresIn: '7d',
  issuer: 'antre-api',
  audience: 'antre-client',
});

// Verify with algorithm whitelist
jwt.verify(token, secret, { algorithms: ['HS256'] });

// Strong password hashing
const hashedPassword = await bcrypt.hash(password, 12); // Minimum 12 rounds
```

**Prevention Strategy:**
- Use `helmet.js` for secure HTTP headers
- Explicitly configure CORS with allowed origins
- Specify allowed algorithms for JWT
- Use strong bcrypt rounds (12+)
- Set explicit body size limits

---

### 2.7 Defense in Depth Ignored

**Risk Description:**  
AI agents may implement single-layer security, relying on only one control point rather than multiple complementary defenses.

**Vulnerable Code (Before):**
```typescript
// ❌ DANGEROUS: Single layer of protection
router.post('/create-offer', async (req, res) => {
  // Only checks authentication, not authorization or business rules
  if (!req.user) return res.status(401).send();
  
  const offer = await prisma.offer.create({ data: req.body });
});
```

**Secure Code (After):**
```typescript
// ✅ SECURE: Multiple defense layers
router.post('/', 
  authenticate,                    // Layer 1: Authentication
  requireRole(UserRole.BUYER),     // Layer 2: Authorization
  asyncHandler(async (req, res) => {
    const data = createOfferSchema.parse(req.body); // Layer 3: Input validation
    
    // Layer 4: Business rule validation
    const buyer = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { kycStatus: true },
    });
    
    if (buyer?.kycStatus !== KycStatus.APPROVED) {
      return res.status(403).json({ 
        error: 'KYC verification required',
        message: 'You must complete KYC verification before making an offer.'
      });
    }
    
    // Layer 5: Transaction isolation
    const result = await prisma.$transaction(async (tx) => {
      // Check for existing offers (race condition prevention)
      const existing = await tx.offer.findFirst({...});
      if (existing) throw new OfferError('Offer already exists', 400);
      
      return tx.offer.create({ data: {...} });
    });
    
    res.status(201).json({ offer: result });
  })
);
```

**Prevention Strategy:**
- Implement authentication, authorization, and validation as separate layers
- Validate business rules in addition to input validation
- Use transactions for critical operations
- Add rate limiting as an additional layer
- Implement monitoring and alerting

---

## 3. Implemented Security Solutions

### 3.1 Authentication & Authorization

#### JWT Secret Validation
```typescript
// apps/api/src/middleware/auth.ts
const getJWTSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
};

// Verify with explicit algorithm
const decoded = jwt.verify(token, getJWTSecret(), {
  algorithms: ['HS256'],
  issuer: process.env.JWT_ISSUER || 'antre-api',
  audience: process.env.JWT_AUDIENCE || 'antre-client',
}) as JWTPayload;
```

#### Role-Based Access Control (RBAC)
```typescript
// apps/api/src/middleware/auth.ts
export const requireRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthenticatedRequest).user;
    
    if (!user) {
      res.status(401).json({ error: 'Unauthorized', message: 'Authentication required.' });
      return;
    }
    
    if (!roles.includes(user.role as UserRole)) {
      res.status(403).json({ 
        error: 'Forbidden',
        message: `Access denied. Required roles: ${roles.join(', ')}`
      });
      return;
    }
    
    next();
  };
};

// Usage
router.post('/', authenticate, requireRole(UserRole.SELLER), handler);
```

#### Admin Self-Modification Prevention
```typescript
// apps/api/src/routes/admin.ts
const preventSelfModification = (req: Request, res: Response, next: NextFunction) => {
  const targetUserId = req.params.id;
  const currentUserId = (req as AuthenticatedRequest).user?.userId;

  if (targetUserId === currentUserId) {
    return res.status(403).json({ error: 'Cannot modify your own account' });
  }
  next();
};

// Usage
router.patch('/users/:id/status', authenticate, requireRole(UserRole.ADMIN), 
  preventSelfModification, handler);
```

---

### 3.2 Input Validation

#### Zod Schema Hardening
```typescript
// apps/api/src/routes/offers.ts
const createOfferSchema = z.object({
  listingId: z.string(),
  amount: z.number()
    .positive({ message: 'Amount must be positive' })
    .min(MIN_OFFER_AMOUNT, { message: `Minimum offer amount is $${MIN_OFFER_AMOUNT.toLocaleString()}` })
    .max(MAX_OFFER_AMOUNT, { message: `Maximum offer amount is $${MAX_OFFER_AMOUNT.toLocaleString()}` }),
  currency: z.string().default('USD'),
  terms: z.string().max(MAX_MESSAGE_LENGTH).optional(),
});
```

#### Whitelist-Based Validation
```typescript
// apps/api/src/routes/listings.ts
const ALLOWED_SORT_FIELDS = ['createdAt', 'askingPrice', 'title', 'revenue', 'viewCount', 'publishedAt'];
const ALLOWED_SORT_ORDERS = ['asc', 'desc'];

router.get('/', asyncHandler(async (req, res) => {
  const { sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
  
  const validatedSortBy = ALLOWED_SORT_FIELDS.includes(sortBy as string) 
    ? sortBy as string 
    : 'createdAt';
  const validatedSortOrder = ALLOWED_SORT_ORDERS.includes(sortOrder as string) 
    ? sortOrder as string 
    : 'desc';
    
  // Safe to use validated parameters
}));
```

#### NoSQL Injection Prevention
```typescript
// Validate UUID format before queries
const createListingPaymentSchema = z.object({
  listingId: z.string().uuid(), // Validates UUID format
});

// Use parameterized queries (Prisma handles this automatically)
const listing = await prisma.listing.findUnique({
  where: { id: listingId }, // Safe - Prisma uses parameterized queries
});
```

---

### 3.3 Rate Limiting

#### Tiered Rate Limiting Strategy
```typescript
// apps/api/src/middleware/rateLimiter.ts

// 1. General API: 100 requests per 15 minutes
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  keyGenerator: createKeyGenerator('general'),
});

// 2. Authentication: 20 requests per 15 minutes
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skipSuccessfulRequests: true,
  keyGenerator: createKeyGenerator('auth'),
});

// 3. Admin: 200 requests per 15 minutes (higher for admin operations)
export const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  keyGenerator: createKeyGenerator('admin'),
});

// 4. Payments: 5 requests per minute (very strict)
export const paymentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  keyGenerator: createKeyGenerator('payment'),
});

// 5. File Uploads: 10 per hour
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: createKeyGenerator('upload'),
});
```

#### Endpoint-Based Rate Limit Configuration
```typescript
// apps/api/src/index.ts
// Apply specific limiters to sensitive endpoints
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/admin', adminLimiter);
app.use('/api/kyc/upload', uploadLimiter);
app.use('/api/payments', paymentLimiter);
app.use('/api/payments/webhook', webhookLimiter);
```

---

### 3.4 File Upload Security

#### Path Traversal Prevention
```typescript
// apps/api/src/services/fileStorage.ts
export const sanitizeFilename = (filename: string): string => {
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error('Invalid file extension');
  }

  const basename = path.basename(filename, ext);
  
  // Sanitize: only allow alphanumeric, hyphens, and underscores
  const sanitized = basename
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .replace(/^[.-]+/, '');
  
  const safeBasename = sanitized.length > 0 ? sanitized : 'file';
  
  return `${safeBasename}${ext}`;
};
```

#### Magic Number Verification
```typescript
// apps/api/src/services/fileStorage.ts
const MAGIC_NUMBERS: Record<string, Buffer[]> = {
  '.jpg': [Buffer.from([0xFF, 0xD8, 0xFF])],
  '.jpeg': [Buffer.from([0xFF, 0xD8, 0xFF])],
  '.png': [Buffer.from([0x89, 0x50, 0x4E, 0x47])],
  '.pdf': [Buffer.from([0x25, 0x50, 0x44, 0x46])], // %PDF
};

export const validateMagicNumber = (filepath: string): boolean => {
  const ext = path.extname(filepath).toLowerCase();
  const magicList = MAGIC_NUMBERS[ext];
  
  if (!magicList) return false;

  const fd = fs.openSync(filepath, 'r');
  const buffer = Buffer.alloc(8);
  fs.readSync(fd, buffer, 0, 8, 0);
  fs.closeSync(fd);

  return magicList.some(magic => {
    for (let i = 0; i < magic.length; i++) {
      if (buffer[i] !== magic[i]) return false;
    }
    return true;
  });
};
```

#### Filename Sanitization
```typescript
// Generate cryptographically secure random filename
export const generateSecureFilename = (originalFilename: string): string => {
  const ext = path.extname(originalFilename).toLowerCase();
  
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error('Invalid file extension');
  }

  const uniqueId = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now();
  
  return `kyc-${timestamp}-${uniqueId}${ext}`;
};
```

#### File Upload Validation Middleware
```typescript
// apps/api/src/services/fileStorage.ts
export const validateFileUpload = (req: any, res: any, next: any) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'At least one file must be uploaded' });
  }

  const files = Array.isArray(req.files) ? req.files : [req.file];
  for (const file of files) {
    if (file && file.path) {
      if (!validateMagicNumber(file.path)) {
        // Delete invalid file
        try { fs.unlinkSync(file.path); } catch {}
        return res.status(400).json({ 
          error: 'File content does not match the declared file type' 
        });
      }
    }
  }
  next();
};
```

---

### 3.5 Payment Security

#### Backend Amount Calculation
```typescript
// apps/api/src/routes/payments.ts
router.post('/create-success-fee', authenticate, asyncHandler(async (req: any, res: Response) => {
  const { offerId } = createSuccessFeeSchema.parse(req.body);

  // Get offer - amount comes from database, not frontend
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: { listing: { select: { sellerId: true } } },
  });

  // Backend calculates success fee from offer amount
  const offerAmount = Number(offer.amount);
  const feeAmount = calculateSuccessFee(offerAmount); // 5% calculation
  const amountInCents = Math.round(feeAmount * 100);

  const result = await createPaymentIntent({
    userId: req.user.userId,
    listingId: offer.listingId,
    offerId,
    type: 'SUCCESS_FEE',
    amount: amountInCents, // Backend calculated amount only
  }, idempotencyKey);

  res.json({
    clientSecret: result.clientSecret,
    amount: result.amount,
    successFee: feeAmount,
    calculatedFrom: offerAmount, // Show user the calculation source
  });
}));
```

#### Idempotency Keys
```typescript
// apps/api/src/services/stripe.ts
export async function createPaymentIntent(
  params: CreatePaymentIntentParams,
  idempotencyKey?: string
) {
  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    // Check for existing pending payment
    const existingPayment = await tx.payment.findFirst({...});
    
    if (existingPayment && existingPayment.createdAt > fiveMinutesAgo) {
      throw new Error('A payment is already in progress for this item');
    }

    // Create payment intent with idempotency key
    const paymentIntent = idempotencyKey
      ? await stripe.paymentIntents.create(paymentIntentOptions, { idempotencyKey })
      : await stripe.paymentIntents.create(paymentIntentOptions);

    // Create pending payment record
    await tx.payment.create({ data: {...} });

    return { clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id };
  });

  return result;
}
```

#### Duplicate Payment Prevention
```typescript
// Check for existing pending session before creating new one
router.post('/create-checkout-session', authenticate, asyncHandler(async (req: any, res: Response) => {
  const existingPayment = await prisma.payment.findFirst({
    where: {
      userId: req.user.userId,
      listingId,
      type: 'LISTING_FEE',
      status: PaymentStatus.PENDING,
    },
    orderBy: { createdAt: 'desc' },
  });

  // Return existing session if still valid (idempotency)
  if (existingPayment && existingPayment.createdAt > oneDayAgo) {
    const session = await stripe.checkout.sessions.retrieve(metadata.checkoutSessionId);
    if (session.status === 'open') {
      return res.json({ sessionId: session.id, url: session.url });
    }
  }

  // Create new session only if no valid existing one
  const result = await createCheckoutSession({...}, idempotencyKey);
}));
```

#### Webhook Event Idempotency
```typescript
// apps/api/src/services/stripe.ts
export async function handlePaymentSuccess(
  stripePaymentIntentId: string,
  stripeChargeId?: string,
  eventId?: string
) {
  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const payment = await tx.payment.findFirst({...});

    if (payment.status === PaymentStatus.COMPLETED) {
      console.log(`Payment ${payment.id} already completed`);
      return;
    }

    // Track processed event ID for idempotency
    if (eventId) {
      const processedEventIds = ((payment.metadata as any)?.processedEventIds as string[]) || [];
      if (processedEventIds.includes(eventId)) {
        console.log(`Event ${eventId} already processed`);
        return;
      }
      metadataUpdates.processedEventIds = [...processedEventIds, eventId];
    }

    await tx.payment.update({...});
  });
}
```

#### Webhook Signature Verification
```typescript
// apps/api/src/routes/payments.ts
router.post('/webhook', asyncHandler(async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig) {
    return res.status(400).json({ error: 'Missing stripe-signature header' });
  }

  if (!endpointSecret) {
    return res.status(500).json({ error: 'Webhook secret not configured' });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Process verified event
}));
```

---

### 3.6 KYC & Compliance

#### KYC Requirement Check
```typescript
// apps/api/src/routes/offers.ts
router.post('/', authenticate, requireRole(UserRole.BUYER), asyncHandler(async (req: any, res: Response) => {
  // KYC Check: Buyer must have APPROVED KYC status
  const buyer = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: { kycStatus: true },
  });
  
  if (!buyer || buyer.kycStatus !== KycStatus.APPROVED) {
    return res.status(403).json({ 
      error: 'KYC verification required', 
      message: 'You must complete KYC verification before making an offer.'
    });
  }
  // Continue with offer creation...
}));
```

#### Transaction Isolation
```typescript
// KYC review with transaction to ensure consistency
router.post('/admin/:id/review', authenticate, requireRole(UserRole.ADMIN), asyncHandler(async (req: any, res) => {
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
  
  res.json({ submission: updatedSubmission });
}));
```

---

## 4. Security Checklist

Use this checklist before every deployment to production:

### Environment Configuration
- [ ] All required environment variables are defined in `.env.example`
- [ ] Environment variables have validation at application startup
- [ ] No non-null assertions (`!`) used for environment variables
- [ ] `NODE_ENV=production` is set
- [ ] Debug/logging modes are disabled in production

### Rate Limiting
- [ ] General API rate limiting is active (100 req/15min)
- [ ] Authentication endpoints have strict rate limits (20 req/15min)
- [ ] Payment endpoints have very strict limits (5 req/min)
- [ ] File upload endpoints are limited (10 req/hour)
- [ ] Rate limit headers are being sent to clients

### Input Validation
- [ ] All user inputs are validated with Zod schemas
- [ ] Whitelist validation is used for dynamic parameters (sort, filter)
- [ ] UUID format is validated before database queries
- [ ] File uploads are validated for type and size
- [ ] Magic number verification is active for uploaded files

### Authentication & Authorization
- [ ] Authentication middleware is applied to all protected routes
- [ ] Role-based access control is implemented for admin endpoints
- [ ] JWT secrets are validated at startup
- [ ] JWT algorithm is explicitly specified and verified
- [ ] Admin self-modification prevention is active
- [ ] Token expiration is configured appropriately

### Payment Security
- [ ] Amounts are calculated on the backend, never from frontend
- [ ] Idempotency keys are used for payment operations
- [ ] Duplicate payment prevention is implemented
- [ ] Webhook signatures are verified
- [ ] Webhook event idempotency is tracked
- [ ] Payment rate limiting is active

### File Upload Security
- [ ] File size limits are configured
- [ ] Filename sanitization prevents path traversal
- [ ] Allowed file types are whitelisted
- [ ] Magic number verification validates actual file content
- [ ] Upload rate limiting is active

### Error Handling
- [ ] Stack traces are not exposed in production
- [ ] Generic error messages are returned for security failures
- [ ] Validation errors don't expose internal implementation details
- [ ] All errors are logged (without sensitive data)

### Security Headers
- [ ] Helmet.js is configured and active
- [ ] Content Security Policy headers are set
- [ ] X-Frame-Options is set to DENY
- [ ] CORS is configured with specific allowed origins
- [ ] Cache-Control headers prevent caching of authenticated responses

### Database Security
- [ ] Prisma is configured with proper connection limits
- [ ] Database transactions are used for multi-step operations
- [ ] Parameterized queries are used (Prisma handles this)
- [ ] Sensitive data is not logged in queries

### Logging & Monitoring
- [ ] Audit logging is implemented for sensitive operations
- [ ] Failed authentication attempts are logged
- [ ] Payment events are logged
- [ ] Admin actions are logged with context (IP, user agent)
- [ ] Logs don't contain sensitive data (passwords, tokens)

---

## 5. AI Agent Security Prompt Templates

### 5.1 Secure Code Generation Prompt Template

```markdown
## Secure Code Prompt Template

Generate code for [feature description] with the following security requirements:

### Mandatory Security Controls:
1. **Input Validation**
   - All inputs must be validated using Zod schemas
   - Whitelist validation for dynamic parameters
   - Maximum length limits on all strings
   - Numeric range validation

2. **Environment Variables**
   - No non-null assertions (`!`) allowed
   - Explicit validation at startup with descriptive errors
   - Type-safe environment configuration

3. **Rate Limiting**
   - Apply appropriate rate limiting based on endpoint sensitivity
   - Use composite keys (IP + user ID) where applicable
   - Document rate limits in comments

4. **Race Condition Prevention**
   - Use database transactions for multi-step operations
   - Check-then-act patterns must be inside transactions
   - Implement idempotency keys for payment operations

5. **File Upload Security** (if applicable)
   - Validate file types using whitelist
   - Verify magic numbers for file content
   - Sanitize filenames to prevent path traversal
   - Limit file sizes appropriately

6. **Authentication & Authorization**
   - Verify authentication before processing
   - Check role-based permissions
   - Prevent privilege escalation (e.g., admin self-modification)

7. **Error Handling**
   - Don't expose stack traces or internal details
   - Log errors with appropriate context
   - Return generic error messages to clients

### Example Pattern to Follow:
\`\`\`typescript
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth';

const schema = z.object({
  field: z.string().min(1).max(100),
});

router.post('/endpoint', 
  authenticate,
  requireRole(UserRole.USER),
  asyncHandler(async (req, res) => {
    const data = schema.parse(req.body);
    
    const result = await prisma.$transaction(async (tx) => {
      // Transaction logic here
    });
    
    res.json({ result });
  })
);
\`\`\`
```

### 5.2 Security Review Prompt Template

```markdown
## Security Review Prompt Template

Review the following code for security vulnerabilities:

### Review Checklist:
1. **Input Validation**
   - [ ] Are all user inputs validated?
   - [ ] Are dynamic parameters whitelisted?
   - [ ] Are there any SQL/NoSQL injection risks?

2. **Authentication**
   - [ ] Is authentication required where appropriate?
   - [ ] Are JWT tokens validated with explicit algorithms?
   - [ ] Is there any bypass possibility?

3. **Authorization**
   - [ ] Are role checks implemented?
   - [ ] Can users access/modify other users' data?
   - [ ] Is there privilege escalation risk?

4. **Data Exposure**
   - [ ] Is sensitive data exposed in responses?
   - [ ] Are error messages revealing too much?
   - [ ] Is proper data filtering applied?

5. **Race Conditions**
   - [ ] Are there check-then-act patterns?
   - [ ] Should transactions be used?
   - [ ] Are idempotency keys needed?

6. **Rate Limiting**
   - [ ] Is rate limiting needed for this endpoint?
   - [ ] Are appropriate limits configured?

7. **Business Logic**
   - [ ] Can amounts/prices be manipulated?
   - [ ] Are state transitions validated?
   - [ ] Is KYC/verification checked?

Please identify any issues and provide secure alternatives.
```

### 5.3 API Endpoint Security Prompt Template

```markdown
## API Endpoint Security Template

Create a secure API endpoint with the following specification:

**Endpoint:** [HTTP_METHOD] /api/[path]
**Purpose:** [Brief description]
**Required Roles:** [Role requirements]

### Security Requirements:
1. Request validation using Zod schema
2. Rate limiting: [X] requests per [timeframe]
3. Authentication required: [Yes/No]
4. Authorization checks: [Specific checks]
5. Transaction required: [Yes/No]
6. Audit logging: [Yes/No]

### Expected Behavior:
- [Describe expected behavior]
- [Error cases to handle]
- [Success response format]

### Generate code that includes:
1. Complete Zod validation schema
2. Proper error handling
3. Rate limiter integration
4. Transaction wrapper (if needed)
5. Security comments explaining each protection
```

---

## 6. Ongoing Security Work

The following security enhancements are planned for future implementation:

### 6.1 Field-Level Encryption (PII)

**Status:** Planned  
**Priority:** High  
**Description:** Encrypt personally identifiable information (PII) at the database level.

```typescript
// Planned implementation
// Encrypt sensitive fields: identity numbers, addresses, phone numbers
@encrypted
identityNumber: string;

@encrypted
address: string;
```

### 6.2 Comprehensive Audit Logging System

**Status:** Planned  
**Priority:** High  
**Description:** Centralized audit logging with tamper-resistant storage.

```typescript
// Planned audit events
- USER_LOGIN_SUCCESS/FAILURE
- PASSWORD_CHANGE
- KYC_STATUS_CHANGE
- OFFER_CREATED/ACCEPTED/REJECTED
- PAYMENT_COMPLETED/FAILED
- ADMIN_ACTION
```

### 6.3 Security Monitoring & Alerting

**Status:** Planned  
**Priority:** High  
**Description:** Real-time security monitoring with automated alerting.

**Planned Alerts:**
- Multiple failed login attempts
- Unusual payment patterns
- Privilege escalation attempts
- Rate limit violations
- Suspicious file uploads

### 6.4 Penetration Testing

**Status:** Planned  
**Priority:** Medium  
**Description:** Annual third-party penetration testing.

**Planned Tests:**
- OWASP Top 10 validation
- Business logic testing
- API security assessment
- Authentication bypass attempts

### 6.5 Dependency Vulnerability Scanning

**Status:** Planned  
**Priority:** High  
**Description:** Automated scanning of dependencies for known vulnerabilities.

**Tools to Implement:**
- `npm audit` in CI/CD pipeline
- Snyk or Dependabot integration
- Regular dependency updates
- Vulnerability notification system

### 6.6 Security Headers Enhancement

**Status:** Planned  
**Priority:** Medium  
**Description:** Enhanced Content Security Policy and security headers.

```typescript
// Planned CSP configuration
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", "data:", "https:"],
    connectSrc: ["'self'", process.env.API_URL],
    fontSrc: ["'self'"],
    objectSrc: ["'none'"],
    mediaSrc: ["'self'"],
    frameSrc: ["'none'"],
  },
}));
```

### 6.7 Session Management Enhancement

**Status:** Planned  
**Priority:** Medium  
**Description:** Improved session management with Redis backend.

```typescript
// Planned features
- Token blacklisting for logout
- Session timeout management
- Concurrent session detection
- Device fingerprinting
```

---

## 7. Security Contact Information

### Reporting Security Issues

If you discover a security vulnerability in this project, please report it following responsible disclosure practices:

**Email:** security@antre.co

**Please include:**
- Description of the vulnerability
- Steps to reproduce
- Potential impact assessment
- Suggested fix (if any)
- Your contact information for follow-up

### Response Timeline

| Severity | Acknowledgment | Initial Response | Resolution Target |
|----------|---------------|------------------|-------------------|
| Critical | 24 hours | 48 hours | 7 days |
| High | 48 hours | 72 hours | 14 days |
| Medium | 72 hours | 1 week | 30 days |
| Low | 1 week | 2 weeks | 60 days |

### Security Team

- **Security Lead:** [Name] - security@antre.co
- **Technical Lead:** [Name] - tech@antre.co
- **On-Call Security:** [Phone] (for critical issues only)

### Security Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [SANS Top 25](https://www.sans.org/top25-software-errors/)
- [CWE/SANS Top 25](https://cwe.mitre.org/top25/)
- [Security Best Practices - Node.js](https://nodejs.org/en/docs/guides/security/)

---

## Appendix A: Security Metrics

### Current Security Posture

| Metric | Value | Target |
|--------|-------|--------|
| Critical vulnerabilities | 0 | 0 |
| High vulnerabilities | 2 | 0 |
| Medium vulnerabilities | 5 | 3 |
| Low vulnerabilities | 8 | 5 |
| Rate limiting coverage | 85% | 100% |
| Input validation coverage | 90% | 100% |
| Audit logging coverage | 40% | 80% |

### Security Incident History

| Date | Incident | Severity | Resolution |
|------|----------|----------|------------|
| - | No incidents reported | - | - |

---

*This document is confidential and intended for internal use only.*  
*Last reviewed: 2026-04-19*  
*Next review scheduled: 2026-07-19*
