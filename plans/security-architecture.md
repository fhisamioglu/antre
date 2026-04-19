# Antre Marketplace - Security Architecture Plan

## Executive Summary

This document provides a comprehensive security hardening plan for the Antre marketplace platform, addressing 38 identified security vulnerabilities (3 CRITICAL, 12 HIGH, 15 MEDIUM, 8 LOW). The plan follows defense-in-depth principles with layered security controls.

## Security Architecture Overview

```mermaid
flowchart TB
    subgraph "Client Layer"
        A[Web Client]
        B[Mobile Client]
    end
    
    subgraph "Edge Security"
        C[WAF/CDN]
        D[Rate Limiter]
        E[DDoS Protection]
    end
    
    subgraph "API Gateway"
        F[Input Validation]
        G[Auth Middleware]
        H[Audit Logger]
    end
    
    subgraph "Application Layer"
        I[Express API]
        J[Authorization RBAC]
        K[Transaction Manager]
    end
    
    subgraph "Data Layer"
        L[Prisma ORM]
        M[PostgreSQL]
        N[Redis Cache]
    end
    
    subgraph "External Services"
        O[Stripe Payment]
        P[File Storage S3]
        Q[Notification Service]
    end
    
    A --> C
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    I --> J
    J --> K
    K --> L
    L --> M
    L --> N
    I --> O
    I --> P
    I --> Q
```

## Critical Issues Summary

| Severity | Issue | Location | Impact |
|----------|-------|----------|--------|
| CRITICAL | Non-null assertion (!) on env vars | auth.ts:19, stripe.ts:6 | App crash, security bypass |
| CRITICAL | No rate limiting | All routes | DoS, brute force |
| CRITICAL | Missing KYC check on listing creation | listings.ts:138 | Financial fraud |
| HIGH | Path traversal in file upload | fileStorage.ts:36 | Arbitrary file access |
| HIGH | No audit logging | All admin routes | No accountability |
| HIGH | Weak input validation | listings.ts:61 | NoSQL injection |
| HIGH | Missing transaction isolation | payments.ts:36 | Race conditions |
| MEDIUM | No file size validation on read | fileStorage.ts | Resource exhaustion |
| MEDIUM | Missing CORS configuration | index.ts | CSRF attacks |
| LOW | No security headers | index.ts | Information disclosure |

---

## 1. Input Validation Hardening

### 1.1 Current Issues
- Zod schemas use `z.record(z.any())` allowing arbitrary data
- NoSQL injection via `sortBy` and `sortOrder` query params (line 61 listings.ts)
- Weak UUID validation allowing malformed IDs
- Missing whitelist validation for enums

### 1.2 Architecture Design

```mermaid
flowchart LR
    A[Raw Input] --> B[Sanitizer]
    B --> C[Schema Validator]
    C --> D[Type Transformer]
    D --> E[Business Validator]
    E --> F[Clean Data]
    
    G[Error Handler] --> H[Standardized Response]
    B -.-> G
    C -.-> G
    D -.-> G
    E -.-> G
```

### 1.3 Implementation Plan

#### Phase 1: Create Validation Utilities

**File: `apps/api/src/lib/validation.ts`**

```typescript
// Strict validation utilities
import { z } from 'zod';

// Whitelist-based enum validation
export const createEnumValidator = <T extends string>(allowed: readonly T[]) => {
  return z.enum(allowed as [T, ...T[]]);
};

// Strict sort validator with whitelist
export const createSortValidator = (allowedFields: string[]) => {
  return z.object({
    sortBy: z.enum(allowedFields as [string, ...string[]]).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  });
};

// Sanitized string - prevents NoSQL injection
export const sanitizedString = z.string()
  .transform((val) => val.replace(/[$.]/g, ''))
  .pipe(z.string().min(1));

// Strict UUID validator
export const strictUuid = z.string().uuid();

// Pagination with max limits
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

// Strict JSON record with key validation
export const strictRecord = (valueSchema: z.ZodTypeAny, maxKeys = 20) => {
  return z.record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]*$/), valueSchema)
    .refine((obj) => Object.keys(obj).length <= maxKeys, {
      message: `Object cannot have more than ${maxKeys} keys`,
    });
};
```

#### Phase 2: Harden Listing Schemas

**File: `apps/api/src/validations/listing.ts`**

```typescript
import { z } from 'zod';
import { sanitizedString, strictRecord, paginationSchema } from '../lib/validation';

const ALLOWED_INDUSTRIES = [
  'technology', 'healthcare', 'finance', 'retail', 
  'manufacturing', 'education', 'media', 'other'
] as const;

const ALLOWED_SORT_FIELDS = [
  'createdAt', 'updatedAt', 'askingPrice', 
  'viewCount', 'publishedAt', 'yearFounded'
] as const;

export const createListingSchema = z.object({
  title: sanitizedString.min(5).max(200),
  description: sanitizedString.min(50).max(10000),
  shortDescription: sanitizedString.max(500).optional(),
  askingPrice: z.number().positive().max(1000000000), // Max 1B
  industry: z.enum(ALLOWED_INDUSTRIES),
  subIndustry: sanitizedString.max(100).optional(),
  location: sanitizedString.min(2).max(200),
  yearFounded: z.number().int().min(1800).max(new Date().getFullYear()).optional(),
  employeeCount: z.enum(['1-10', '11-50', '51-200', '201-500', '500+']).optional(),
  financials: strictRecord(z.number().nonnegative(), 10).optional(),
  metrics: strictRecord(z.union([z.number(), z.object({})]), 15).optional(),
  techStack: z.array(sanitizedString.max(50)).max(20).optional(),
  reasonForSelling: sanitizedString.max(2000).optional(),
  includedAssets: sanitizedString.max(2000).optional(),
});

export const listingQuerySchema = paginationSchema.extend({
  industry: z.enum(ALLOWED_INDUSTRIES).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  location: sanitizedString.max(100).optional(),
  sortBy: z.enum(ALLOWED_SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).refine((data) => {
  if (data.minPrice && data.maxPrice && data.minPrice > data.maxPrice) {
    return false;
  }
  return true;
}, {
  message: 'minPrice cannot be greater than maxPrice',
  path: ['minPrice'],
});
```

#### Phase 3: Create Validation Middleware

**File: `apps/api/src/middleware/validation.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { logger } from '../lib/logger';

export const validate = (schema: z.ZodSchema, source: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = source === 'body' ? req.body : source === 'query' ? req.query : req.params;
      const validated = schema.parse(data);
      
      // Replace with validated/cleaned data
      if (source === 'body') req.body = validated;
      else if (source === 'query') req.query = validated;
      else req.params = validated;
      
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        // Log validation failures for security monitoring
        logger.warn('Validation failed', {
          path: req.path,
          ip: req.ip,
          errors: error.errors.map(e => ({
            field: e.path.join('.'),
            code: e.code,
          })),
        });
        
        return res.status(400).json({
          error: 'Validation failed',
          details: error.errors.map(e => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        });
      }
      next(error);
    }
  };
};

// Strict mode - rejects any extra fields
export const validateStrict = (schema: z.ZodSchema, source: 'body' | 'query' | 'params' = 'body') => {
  const strictSchema = schema.strict();
  return validate(strictSchema, source);
};
```

### 1.4 Test Strategy

```typescript
// Test cases for validation

describe('Listing Validation', () => {
  test('rejects NoSQL injection in sortBy', () => {
    const result = listingQuerySchema.safeParse({ sortBy: '$where' });
    expect(result.success).toBe(false);
  });
  
  test('rejects price manipulation', () => {
    const result = createListingSchema.safeParse({
      askingPrice: -1000, // Negative
    });
    expect(result.success).toBe(false);
  });
  
  test('rejects excessive keys in financials', () => {
    const result = createListingSchema.safeParse({
      financials: Object.fromEntries(
        Array(25).fill(0).map((_, i) => [`key${i}`, 100])
      ),
    });
    expect(result.success).toBe(false);
  });
  
  test('sanitizes malicious strings', () => {
    const result = createListingSchema.safeParse({
      title: 'Test{$ne:null}', // NoSQL injection attempt
    });
    expect(result.success).toBe(true);
    expect(result.data.title).not.toContain('$');
  });
});
```

---

## 2. Authentication & Authorization Hardening

### 2.1 Current Issues
- Non-null assertion on JWT_SECRET (line 19 auth.ts)
- No token refresh mechanism
- Missing token revocation capability
- Admin can change own role (privilege escalation)
- No MFA support

### 2.2 Architecture Design

```mermaid
flowchart TB
    A[Login Request] --> B{Credentials Valid?}
    B -->|No| C[Increment Failed Attempts]
    C --> D{Max Attempts?}
    D -->|Yes| E[Lock Account]
    D -->|No| F[Return 401]
    B -->|Yes| G[Generate Tokens]
    G --> H[Access Token<br/>15 min expiry]
    G --> I[Refresh Token<br/>7 day expiry]
    H --> J[Store Token Hash]
    I --> K[Store Refresh Hash]
    J --> L[Return Tokens]
    K --> L
    
    M[Protected Route] --> N{Token Valid?}
    N -->|No| O[Return 401]
    N -->|Yes| P{Role Authorized?}
    P -->|No| Q[Return 403]
    P -->|Yes| R{Resource Owner?}
    R -->|No| S[Return 403]
    R -->|Yes| T[Process Request]
```

### 2.3 Implementation Plan

#### Phase 1: Environment Variable Validation

**File: `apps/api/src/lib/env.ts`**

```typescript
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3001'),
  
  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  
  // Auth - Enforce minimum lengths
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET is required'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  
  // Stripe
  STRIPE_SECRET_KEY: z.string().min(1, 'STRIPE_SECRET_KEY is required'),
  STRIPE_WEBHOOK_SECRET: z.string().min(1, 'STRIPE_WEBHOOK_SECRET is required'),
  
  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000), // 15 min
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(100),
  
  // Redis
  REDIS_URL: z.string().default('redis://localhost:6379'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  parsed.error.errors.forEach((err) => {
    console.error(`  ${err.path.join('.')}: ${err.message}`);
  });
  process.exit(1);
}

export const env = parsed.data;
```

#### Phase 2: Enhanced Auth Middleware

**File: `apps/api/src/middleware/auth.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWTPayload, UserRole } from '../types';
import { env } from '../lib/env';
import { prisma } from '../lib/prisma';
import { redis } from '../lib/redis';

export interface AuthenticatedRequest extends Request {
  user: JWTPayload;
  tokenId: string;
}

// Token blacklist check
const isTokenRevoked = async (jti: string): Promise<boolean> => {
  const revoked = await redis.get(`token:revoked:${jti}`);
  return revoked === '1';
};

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'], // Explicit algorithm
    }) as JWTPayload & { jti: string };
    
    // Check if token is revoked
    if (await isTokenRevoked(decoded.jti)) {
      return res.status(401).json({ error: 'Token has been revoked' });
    }
    
    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, status: true, role: true },
    });
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    
    if (user.status === 'SUSPENDED') {
      return res.status(403).json({ error: 'Account suspended' });
    }
    
    // Check if role changed (token invalidated)
    if (user.role !== decoded.role) {
      return res.status(401).json({ error: 'Token invalidated due to role change' });
    }
    
    (req as AuthenticatedRequest).user = decoded;
    (req as AuthenticatedRequest).tokenId = decoded.jti;
    
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    res.status(401).json({ error: 'Authentication failed' });
  }
};

// Role-based access control with ownership check
export const requireRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as AuthenticatedRequest).user;
    
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    if (!roles.includes(user.role as UserRole)) {
      // Log unauthorized access attempt
      logger.warn('Unauthorized role access attempt', {
        userId: user.userId,
        required: roles,
        actual: user.role,
        path: req.path,
        ip: req.ip,
      });
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    
    next();
  };
};

// Ownership check middleware
export const requireOwnership = (
  paramName: string,
  model: 'user' | 'listing' | 'offer'
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = (req as AuthenticatedRequest).user;
    const resourceId = req.params[paramName];
    
    if (!resourceId) {
      return res.status(400).json({ error: 'Resource ID required' });
    }
    
    // Admin can access everything
    if (user.role === UserRole.ADMIN) {
      return next();
    }
    
    let ownerId: string | null = null;
    
    switch (model) {
      case 'user':
        ownerId = resourceId;
        break;
      case 'listing':
        const listing = await prisma.listing.findUnique({
          where: { id: resourceId },
          select: { sellerId: true },
        });
        ownerId = listing?.sellerId || null;
        break;
      case 'offer':
        const offer = await prisma.offer.findUnique({
          where: { id: resourceId },
          select: { buyerId: true, listing: { select: { sellerId: true } } },
        });
        // Either buyer or seller can access
        if (offer && (offer.buyerId === user.userId || offer.listing.sellerId === user.userId)) {
          return next();
        }
        break;
    }
    
    if (ownerId !== user.userId) {
      logger.warn('Unauthorized resource access', {
        userId: user.userId,
        resourceId,
        model,
        path: req.path,
        ip: req.ip,
      });
      return res.status(403).json({ error: 'Access denied' });
    }
    
    next();
  };
};

// Prevent privilege escalation - admin cannot change own critical fields
export const preventSelfModification = (
  paramName: string,
  restrictedFields: string[]
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as AuthenticatedRequest).user;
    const targetUserId = req.params[paramName];
    
    if (user.userId === targetUserId) {
      const attemptedChanges = restrictedFields.filter(field => req.body[field] !== undefined);
      if (attemptedChanges.length > 0) {
        logger.warn('Self-modification attempt', {
          userId: user.userId,
          fields: attemptedChanges,
          ip: req.ip,
        });
        return res.status(403).json({ 
          error: 'Cannot modify own account through this endpoint',
          restrictedFields: attemptedChanges,
        });
      }
    }
    
    next();
  };
};
```

#### Phase 3: Token Refresh System

**File: `apps/api/src/routes/auth.ts`**

```typescript
// Add to existing auth routes

// Token refresh
router.post('/refresh', asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token required' });
  }
  
  try {
    const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
      userId: string;
      jti: string;
    };
    
    // Check if refresh token is revoked
    const stored = await redis.get(`refresh:${decoded.jti}`);
    if (!stored) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
    
    // Verify user still exists and active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, status: true },
    });
    
    if (!user || user.status === 'SUSPENDED') {
      await redis.del(`refresh:${decoded.jti}`);
      return res.status(401).json({ error: 'User invalid' });
    }
    
    // Generate new tokens
    const newTokens = generateTokens(user);
    
    // Revoke old refresh token (rotation)
    await redis.del(`refresh:${decoded.jti}`);
    
    res.json(newTokens);
  } catch (error) {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
}));

// Logout (revoke tokens)
router.post('/logout', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { refreshToken } = req.body;
  
  // Revoke access token
  await redis.setex(`token:revoked:${req.tokenId}`, 900, '1'); // 15 min TTL
  
  // Revoke refresh token if provided
  if (refreshToken) {
    try {
      const decoded = jwt.decode(refreshToken) as { jti: string };
      if (decoded?.jti) {
        await redis.del(`refresh:${decoded.jti}`);
      }
    } catch {
      // Ignore decode errors
    }
  }
  
  res.json({ message: 'Logged out successfully' });
}));

// Generate tokens helper
function generateTokens(user: { id: string; email: string; role: string }) {
  const jti = crypto.randomUUID();
  const refreshJti = crypto.randomUUID();
  
  const accessToken = jwt.sign(
    { userId: user.id, email: user.email, role: user.role, jti },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN, algorithm: 'HS256' }
  );
  
  const refreshToken = jwt.sign(
    { userId: user.id, jti: refreshJti },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN, algorithm: 'HS256' }
  );
  
  // Store refresh token hash in Redis
  const refreshExpires = parseInt(env.JWT_REFRESH_EXPIRES_IN) * 24 * 60 * 60; // Convert days to seconds
  redis.setex(`refresh:${refreshJti}`, refreshExpires, user.id);
  
  return { accessToken, refreshToken, expiresIn: 900 }; // 15 min
}
```

### 2.4 Test Strategy

```typescript
describe('Authentication Security', () => {
  test('rejects expired tokens', async () => {
    const expiredToken = jwt.sign(
      { userId: 'test', role: 'BUYER', jti: 'test' },
      env.JWT_SECRET,
      { expiresIn: '-1s' }
    );
    
    const res = await request(app)
      .get('/api/protected')
      .set('Authorization', `Bearer ${expiredToken}`);
    
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_EXPIRED');
  });
  
  test('prevents admin self-role-change', async () => {
    const adminToken = generateToken({ userId: 'admin-1', role: 'ADMIN' });
    
    const res = await request(app)
      .patch('/api/admin/users/admin-1/role')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'BUYER' });
    
    expect(res.status).toBe(403);
  });
  
  test('revokes token after logout', async () => {
    const token = generateToken({ userId: 'test', role: 'BUYER' });
    
    await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    
    const res = await request(app)
      .get('/api/protected')
      .set('Authorization', `Bearer ${token}`);
    
    expect(res.status).toBe(401);
  });
});
```

---

## 3. Rate Limiting & Throttling Strategy

### 3.1 Architecture Design

```mermaid
flowchart LR
    A[Request] --> B{Rate Limit Check}
    B -->|Exceeded| C[429 Too Many Requests]
    B -->|OK| D[Process Request]
    
    E[Redis Store] --> B
    
    subgraph "Rate Limit Tiers"
        F[Public: 100/15min]
        G[Auth: 20/15min]
        H[Admin: 200/15min]
        I[Upload: 10/hour]
        J[Payment: 5/min]
    end
```

### 3.2 Implementation Plan

#### Phase 1: Rate Limiting Middleware

**File: `apps/api/src/middleware/rateLimiter.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { Redis } from 'ioredis';
import { logger } from '../lib/logger';
import { env } from '../lib/env';

const redis = new Redis(env.REDIS_URL);

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
  skipSuccessfulRequests?: boolean;
}

// Sliding window rate limiter
export const createRateLimiter = (config: RateLimitConfig) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const identifier = getIdentifier(req);
    const key = `${config.keyPrefix}:${identifier}`;
    const now = Date.now();
    const windowStart = now - config.windowMs;
    
    try {
      // Clean old entries and count current
      const pipeline = redis.pipeline();
      pipeline.zremrangebyscore(key, 0, windowStart);
      pipeline.zcard(key);
      pipeline.zadd(key, now, `${now}-${Math.random()}`);
      pipeline.pexpire(key, config.windowMs);
      
      const results = await pipeline.exec();
      const currentCount = results?.[1]?.[1] as number || 0;
      
      // Set rate limit headers
      res.setHeader('X-RateLimit-Limit', config.maxRequests);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, config.maxRequests - currentCount - 1));
      res.setHeader('X-RateLimit-Window', config.windowMs);
      
      if (currentCount >= config.maxRequests) {
        logger.warn('Rate limit exceeded', {
          identifier,
          path: req.path,
          count: currentCount,
        });
        
        return res.status(429).json({
          error: 'Too many requests',
          retryAfter: Math.ceil(config.windowMs / 1000),
        });
      }
      
      next();
    } catch (error) {
      // Fail open - allow request if Redis is down
      logger.error('Rate limiter error', { error });
      next();
    }
  };
};

function getIdentifier(req: Request): string {
  // Use authenticated user ID if available, otherwise IP
  const userId = (req as any).user?.userId;
  if (userId) return `user:${userId}`;
  
  // Use X-Forwarded-For if behind proxy
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded ? (forwarded as string).split(',')[0].trim() : req.ip;
  return `ip:${ip}`;
}

// Pre-configured rate limiters
export const rateLimiters = {
  // General API: 100 requests per 15 minutes
  general: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 100,
    keyPrefix: 'rl:general',
  }),
  
  // Authentication endpoints: 20 requests per 15 minutes
  auth: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 20,
    keyPrefix: 'rl:auth',
  }),
  
  // Admin endpoints: 200 requests per 15 minutes
  admin: createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 200,
    keyPrefix: 'rl:admin',
  }),
  
  // File uploads: 10 per hour
  upload: createRateLimiter({
    windowMs: 60 * 60 * 1000,
    maxRequests: 10,
    keyPrefix: 'rl:upload',
  }),
  
  // Payment endpoints: 5 per minute
  payment: createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 5,
    keyPrefix: 'rl:payment',
  }),
  
  // Strict: 3 per minute (for sensitive operations)
  strict: createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 3,
    keyPrefix: 'rl:strict',
  }),
};

// Dynamic rate limiter based on user role
export const dynamicRateLimiter = async (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user;
  
  if (!user) {
    // Unauthenticated - use strict limits
    return rateLimiters.auth(req, res, next);
  }
  
  switch (user.role) {
    case 'ADMIN':
      return rateLimiters.admin(req, res, next);
    default:
      return rateLimiters.general(req, res, next);
  }
};
```

#### Phase 2: Apply Rate Limiting to Routes

**File: `apps/api/src/routes/index.ts`**

```typescript
import { rateLimiters } from '../middleware/rateLimiter';

// Auth routes - strict limiting
router.use('/auth/login', rateLimiters.auth);
router.use('/auth/register', rateLimiters.auth);
router.use('/auth/refresh', rateLimiters.auth);

// Payment routes - very strict
router.use('/payments', rateLimiters.payment);

// Upload routes - hourly limit
router.use('/kyc/upload', rateLimiters.upload);

// Admin routes - higher limit but still protected
router.use('/admin', rateLimiters.admin);
```

---

## 4. File Upload Security

### 4.1 Current Issues
- Path traversal via `path.extname()` (line 36 fileStorage.ts)
- No magic number verification
- Missing file ownership tracking
- No malware scanning
- Direct file access via URL

### 4.2 Architecture Design

```mermaid
flowchart TB
    A[File Upload] --> B[Size Check]
    B -->|Too Large| C[Reject]
    B -->|OK| D[Magic Number Check]
    D -->|Invalid| E[Reject]
    D -->|Valid| F[Filename Sanitization]
    F --> G[Virus Scan]
    G -->|Infected| H[Quarantine]
    G -->|Clean| I[Store in Isolated Dir]
    I --> J[Generate Random UUID]
    J --> K[Store Metadata in DB]
    K --> L[Return Signed URL]
    
    M[File Access] --> N{Valid Signature?}
    N -->|No| O[403 Forbidden]
    N -->|Yes| P{Not Expired?}
    P -->|No| Q[403 Forbidden]
    P -->|Yes| R[Stream File]
```

### 4.3 Implementation Plan

#### Phase 1: Secure File Storage Service

**File: `apps/api/src/services/fileStorageSecure.ts`**

```typescript
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  endpoint: process.env.AWS_ENDPOINT || undefined,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET!;

// Magic numbers for file validation
const MAGIC_NUMBERS: Record<string, Buffer[]> = {
  'image/jpeg': [Buffer.from([0xFF, 0xD8, 0xFF])],
  'image/png': [Buffer.from([0x89, 0x50, 0x4E, 0x47])],
  'application/pdf': [Buffer.from([0x25, 0x50, 0x44, 0x46])],
};

// File type configuration
const FILE_CONFIG = {
  maxSize: 5 * 1024 * 1024, // 5MB
  allowedTypes: ['image/jpeg', 'image/png', 'application/pdf'],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.pdf'],
};

// Validate file by magic number
async function validateMagicNumber(buffer: Buffer, mimeType: string): Promise<boolean> {
  const magicNumbers = MAGIC_NUMBERS[mimeType];
  if (!magicNumbers) return false;
  
  return magicNumbers.some(magic => 
    buffer.slice(0, magic.length).equals(magic)
  );
}

// Sanitize filename - remove path traversal attempts
function sanitizeFilename(filename: string): string {
  // Remove path components
  let sanitized = path.basename(filename);
  
  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '');
  
  // Remove control characters
  sanitized = sanitized.replace(/[\x00-\x1f\x7f]/g, '');
  
  // Limit length
  sanitized = sanitized.slice(0, 100);
  
  // Ensure has extension
  const ext = path.extname(sanitized).toLowerCase();
  if (!FILE_CONFIG.allowedExtensions.includes(ext)) {
    throw new Error('Invalid file extension');
  }
  
  return sanitized;
}

// Generate secure random filename
function generateSecureFilename(originalName: string): string {
  const timestamp = Date.now();
  const random = crypto.randomBytes(16).toString('hex');
  const ext = path.extname(originalName).toLowerCase();
  return `${timestamp}-${random}${ext}`;
}

// Malware scan simulation (integrate with ClamAV or similar)
async function scanForMalware(buffer: Buffer): Promise<{ clean: boolean; threat?: string }> {
  // TODO: Integrate with ClamAV or cloud scanning service
  // For now, basic checks:
  
  // Check for PHP tags
  const content = buffer.toString('utf-8', 0, Math.min(buffer.length, 4096));
  if (content.includes('<?php') || content.includes('<?=')) {
    return { clean: false, threat: 'PHP code detected' };
  }
  
  // Check for executable markers
  if (buffer.slice(0, 2).equals(Buffer.from([0x4D, 0x5A]))) { // Windows executable
    return { clean: false, threat: 'Executable file detected' };
  }
  
  return { clean: true };
}

// Upload file with full security
export async function uploadFile(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  userId: string,
  documentType: string
): Promise<{ fileId: string; url: string }> {
  // 1. Validate size
  if (buffer.length > FILE_CONFIG.maxSize) {
    throw new Error(`File too large. Max size: ${FILE_CONFIG.maxSize / 1024 / 1024}MB`);
  }
  
  // 2. Validate mime type
  if (!FILE_CONFIG.allowedTypes.includes(mimeType)) {
    throw new Error('Invalid file type');
  }
  
  // 3. Validate magic number
  if (!(await validateMagicNumber(buffer, mimeType))) {
    throw new Error('File content does not match extension');
  }
  
  // 4. Sanitize filename
  const sanitizedName = sanitizeFilename(originalName);
  
  // 5. Scan for malware
  const scanResult = await scanForMalware(buffer);
  if (!scanResult.clean) {
    logger.error('Malware detected', {
      userId,
      filename: sanitizedName,
      threat: scanResult.threat,
    });
    throw new Error('File failed security scan');
  }
  
  // 6. Generate secure storage key
  const storageKey = generateSecureFilename(sanitizedName);
  const s3Key = `uploads/${userId}/${documentType}/${storageKey}`;
  
  // 7. Upload to S3 with encryption
  await s3Client.send(new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: s3Key,
    Body: buffer,
    ContentType: mimeType,
    ServerSideEncryption: 'AES256',
    Metadata: {
      'original-name': encodeURIComponent(sanitizedName),
      'uploaded-by': userId,
      'document-type': documentType,
    },
  }));
  
  // 8. Store metadata in database
  const fileRecord = await prisma.fileUpload.create({
    data: {
      userId,
      originalName: sanitizedName,
      storageKey: s3Key,
      mimeType,
      size: buffer.length,
      documentType,
      status: 'ACTIVE',
    },
  });
  
  logger.info('File uploaded securely', {
    fileId: fileRecord.id,
    userId,
    size: buffer.length,
  });
  
  return {
    fileId: fileRecord.id,
    url: `/api/files/${fileRecord.id}`, // Internal reference only
  };
}

// Generate signed URL for file access
export async function getFileAccessUrl(
  fileId: string,
  userId: string,
  expiresIn: number = 300 // 5 minutes
): Promise<string | null> {
  // Verify ownership
  const file = await prisma.fileUpload.findFirst({
    where: {
      id: fileId,
      userId,
      status: 'ACTIVE',
    },
  });
  
  if (!file) {
    return null;
  }
  
  // Generate signed URL
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: file.storageKey,
  });
  
  return await getSignedUrl(s3Client, command, { expiresIn });
}

// Delete file
export async function deleteFile(fileId: string, userId: string): Promise<boolean> {
  const file = await prisma.fileUpload.findFirst({
    where: {
      id: fileId,
      userId,
    },
  });
  
  if (!file) {
    return false;
  }
  
  // Soft delete in DB
  await prisma.fileUpload.update({
    where: { id: fileId },
    data: { status: 'DELETED', deletedAt: new Date() },
  });
  
  // Schedule actual S3 deletion (async)
  // await s3Client.send(new DeleteObjectCommand({...}));
  
  return true;
}
```

#### Phase 2: Database Schema Update

**Add to `apps/api/prisma/schema.prisma`:**

```prisma
model FileUpload {
  id           String @id @default(uuid())
  userId       String
  originalName String
  storageKey   String @unique
  mimeType     String
  size         Int
  documentType String // 'id-front', 'passport', etc.
  
  status       FileStatus @default(ACTIVE)
  createdAt    DateTime   @default(now())
  deletedAt    DateTime?
  
  // Relations
  user User @relation(fields: [userId], references: [id])
  
  @@map("file_uploads")
}

enum FileStatus {
  ACTIVE
  DELETED
  QUARANTINED
}
```

#### Phase 3: Secure File Routes

**File: `apps/api/src/routes/files.ts`**

```typescript
import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getFileAccessUrl } from '../services/fileStorageSecure';
import { asyncHandler } from '../middleware/errorHandler';
import { rateLimiters } from '../middleware/rateLimiter';

const router = Router();

// Get file - signed URL redirect
router.get('/:fileId',
  authenticate,
  rateLimiters.general,
  asyncHandler(async (req: any, res) => {
    const { fileId } = req.params;
    
    const signedUrl = await getFileAccessUrl(fileId, req.user.userId);
    
    if (!signedUrl) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Redirect to signed S3 URL
    res.redirect(signedUrl);
  })
);

export { router as fileRouter };
```

---

## 5. Payment Security Hardening

### 5.1 Current Issues
- Amount sent from client (line 72 payments.ts)
- No idempotency keys
- Missing transaction isolation
- Success fee calculated from client amount

### 5.2 Architecture Design

```mermaid
flowchart TB
    A[Payment Request] --> B{Valid KYC?}
    B -->|No| C[Reject]
    B -->|Yes| D{Idempotency Key?}
    D -->|Duplicate| E[Return Cached Response]
    D -->|New| F[Calculate Amount Server-Side]
    F --> G[Create Payment Intent]
    G --> H[Store in DB with PENDING]
    H --> I[Return Client Secret]
    
    J[Webhook] --> K{Valid Signature?}
    K -->|No| L[Reject]
    K -->|Yes| M[Process in Transaction]
    M --> N[Update Payment Status]
    N --> O[Update Listing/Order]
    O --> P[Send Notifications]
```

### 5.3 Implementation Plan

#### Phase 1: Secure Payment Service

**File: `apps/api/src/services/paymentSecure.ts`**

```typescript
import Stripe from 'stripe';
import { prisma } from '../lib/prisma';
import { env } from '../lib/env';
import { logger } from '../lib/logger';
import { PaymentStatus } from '../types';
import crypto from 'crypto';

const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
  typescript: true,
});

// Server-side fee calculation
const LISTING_FEE_CENTS = 5000; // $50.00
const SUCCESS_FEE_PERCENTAGE = 5;

interface CreatePaymentParams {
  userId: string;
  listingId: string;
  offerId?: string;
  type: 'LISTING_FEE' | 'SUCCESS_FEE';
  idempotencyKey: string;
}

// Calculate amount server-side only
function calculateAmount(type: 'LISTING_FEE' | 'SUCCESS_FEE', offerId?: string): Promise<number> {
  if (type === 'LISTING_FEE') {
    return Promise.resolve(LISTING_FEE_CENTS);
  }
  
  if (type === 'SUCCESS_FEE' && offerId) {
    // Fetch offer amount from database - NEVER trust client
    return prisma.offer.findUnique({
      where: { id: offerId },
      select: { amount: true },
    }).then(offer => {
      if (!offer) throw new Error('Offer not found');
      const feeAmount = Math.round(offer.amount * 100 * (SUCCESS_FEE_PERCENTAGE / 100));
      return feeAmount;
    });
  }
  
  throw new Error('Invalid payment type');
}

// Create payment with full security
export async function createSecurePayment(params: CreatePaymentParams) {
  const { userId, listingId, offerId, type, idempotencyKey } = params;
  
  return await prisma.$transaction(async (tx) => {
    // 1. Verify KYC status
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { kycStatus: true, email: true, firstName: true, lastName: true },
    });
    
    if (!user || user.kycStatus !== 'APPROVED') {
      throw new Error('KYC verification required');
    }
    
    // 2. Verify listing ownership
    const listing = await tx.listing.findUnique({
      where: { id: listingId },
      select: { sellerId: true, status: true, title: true },
    });
    
    if (!listing) {
      throw new Error('Listing not found');
    }
    
    if (listing.sellerId !== userId) {
      throw new Error('Unauthorized');
    }
    
    // 3. Check for existing payment with same idempotency key
    const existingPayment = await tx.payment.findFirst({
      where: {
        userId,
        listingId,
        type,
        metadata: {
          path: ['idempotencyKey'],
          equals: idempotencyKey,
        },
      },
    });
    
    if (existingPayment) {
      // Return existing payment intent
      return {
        clientSecret: existingPayment.stripePaymentIntentId,
        paymentId: existingPayment.id,
        cached: true,
      };
    }
    
    // 4. Calculate amount server-side
    const amount = await calculateAmount(type, offerId);
    
    // 5. Create Stripe customer if needed
    let customerId: string;
    const existingCustomer = await tx.payment.findFirst({
      where: { userId },
      select: { metadata: true },
      orderBy: { createdAt: 'desc' },
    });
    
    if (existingCustomer?.metadata && (existingCustomer.metadata as any).customerId) {
      customerId = (existingCustomer.metadata as any).customerId;
    } else {
      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName} ${user.lastName}`,
        metadata: { userId },
      });
      customerId = customer.id;
    }
    
    // 6. Create payment intent with idempotency key
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
      customer: customerId,
      metadata: {
        userId,
        listingId,
        type,
        offerId: offerId || '',
        idempotencyKey,
      },
      automatic_payment_methods: { enabled: true },
    }, {
      idempotencyKey, // Prevents duplicate charges
    });
    
    // 7. Create payment record
    const payment = await tx.payment.create({
      data: {
        userId,
        type,
        amount: amount / 100,
        currency: 'USD',
        status: PaymentStatus.PENDING,
        stripePaymentIntentId: paymentIntent.id,
        listingId,
        offerId,
        metadata: {
          customerId,
          idempotencyKey,
        },
      },
    });
    
    logger.info('Payment intent created', {
      paymentId: payment.id,
      userId,
      amount,
      type,
    });
    
    return {
      clientSecret: paymentIntent.client_secret,
      paymentId: payment.id,
      amount: amount / 100,
    };
  }, {
    isolationLevel: 'Serializable', // Prevent race conditions
  });
}

// Webhook handler with signature verification
export async function handleWebhook(payload: string, signature: string): Promise<void> {
  // 1. Verify signature
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch (err: any) {
    logger.error('Webhook signature verification failed', { error: err.message });
    throw new Error('Invalid signature');
  }
  
  // 2. Process event in transaction
  await prisma.$transaction(async (tx) => {
    // Check for duplicate event
    const existingEvent = await tx.webhookEvent.findUnique({
      where: { stripeEventId: event.id },
    });
    
    if (existingEvent) {
      logger.info('Duplicate webhook event', { eventId: event.id });
      return;
    }
    
    // Store event for audit
    await tx.webhookEvent.create({
      data: {
        stripeEventId: event.id,
        type: event.type,
        processed: false,
      },
    });
    
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const pi = event.data.object as Stripe.PaymentIntent;
        await handlePaymentSuccess(tx, pi);
        break;
      }
      case 'payment_intent.payment_failed': {
        const pi = event.data.object as Stripe.PaymentIntent;
        await handlePaymentFailure(tx, pi);
        break;
      }
      default:
        logger.info('Unhandled webhook event', { type: event.type });
    }
    
    // Mark as processed
    await tx.webhookEvent.update({
      where: { stripeEventId: event.id },
      data: { processed: true, processedAt: new Date() },
    });
  });
}

async function handlePaymentSuccess(tx: any, paymentIntent: Stripe.PaymentIntent) {
  const metadata = paymentIntent.metadata;
  
  // Update payment status
  const payment = await tx.payment.updateMany({
    where: { stripePaymentIntentId: paymentIntent.id },
    data: {
      status: PaymentStatus.COMPLETED,
      stripeChargeId: paymentIntent.latest_charge as string,
      completedAt: new Date(),
    },
  });
  
  if (metadata?.type === 'LISTING_FEE') {
    // Activate listing
    await tx.listing.update({
      where: { id: metadata.listingId },
      data: { status: 'ACTIVE', publishedAt: new Date() },
    });
  }
  
  logger.info('Payment completed', {
    paymentIntentId: paymentIntent.id,
    amount: paymentIntent.amount,
  });
}

async function handlePaymentFailure(tx: any, paymentIntent: Stripe.PaymentIntent) {
  await tx.payment.updateMany({
    where: { stripePaymentIntentId: paymentIntent.id },
    data: {
      status: PaymentStatus.FAILED,
      failureMessage: paymentIntent.last_payment_error?.message,
    },
  });
}
```

#### Phase 2: Schema Updates

**Add to `apps/api/prisma/schema.prisma`:**

```prisma
model Payment {
  // ... existing fields ...
  
  // Security fields
  idempotencyKey String? @unique
  completedAt    DateTime?
  failureMessage String?
  
  @@index([userId, status])
  @@index([stripePaymentIntentId])
}

model WebhookEvent {
  id            String   @id @default(uuid())
  stripeEventId String   @unique
  type          String
  processed     Boolean  @default(false)
  processedAt   DateTime?
  createdAt     DateTime @default(now())
  
  @@map("webhook_events")
}
```

---

## 6. Audit & Monitoring System

### 6.1 Architecture Design

```mermaid
flowchart TB
    A[User Action] --> B[Auth Middleware]
    B --> C[Audit Logger]
    C --> D{Action Type}
    D -->|Sensitive| E[Immediate Store]
    D -->|Normal| F[Buffer Queue]
    E --> G[(PostgreSQL)]
    F --> G
    G --> H[Analytics Dashboard]
    
    I[Security Event] --> J[Alert System]
    J -->|Critical| K[PagerDuty/Slack]
    J -->|Warning| L[Email Alert]
```

### 6.2 Implementation Plan

#### Phase 1: Audit Logger

**File: `apps/api/src/lib/audit.ts`**

```typescript
import { prisma } from './prisma';
import { logger } from './logger';
import { Request } from 'express';

export enum AuditAction {
  // Auth
  LOGIN = 'LOGIN',
  LOGIN_FAILED = 'LOGIN_FAILED',
  LOGOUT = 'LOGOUT',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  TOKEN_REFRESH = 'TOKEN_REFRESH',
  
  // User Management
  USER_CREATED = 'USER_CREATED',
  USER_UPDATED = 'USER_UPDATED',
  USER_DELETED = 'USER_DELETED',
  ROLE_CHANGED = 'ROLE_CHANGED',
  
  // Admin Actions
  ADMIN_LOGIN = 'ADMIN_LOGIN',
  USER_STATUS_CHANGED = 'USER_STATUS_CHANGED',
  LISTING_REVIEWED = 'LISTING_REVIEWED',
  KYC_REVIEWED = 'KYC_REVIEWED',
  
  // Payments
  PAYMENT_INITIATED = 'PAYMENT_INITIATED',
  PAYMENT_COMPLETED = 'PAYMENT_COMPLETED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  
  // Listings
  LISTING_CREATED = 'LISTING_CREATED',
  LISTING_UPDATED = 'LISTING_UPDATED',
  LISTING_PUBLISHED = 'LISTING_PUBLISHED',
  LISTING_DELISTED = 'LISTING_DELISTED',
  
  // Security Events
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  UNAUTHORIZED_ACCESS = 'UNAUTHORIZED_ACCESS',
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  SUSPICIOUS_ACTIVITY = 'SUSPICIOUS_ACTIVITY',
}

interface AuditLogParams {
  action: AuditAction;
  userId?: string;
  targetUserId?: string;
  resourceType?: string;
  resourceId?: string;
  metadata?: Record<string, any>;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  req?: Request;
}

export async function logAudit(params: AuditLogParams) {
  const { action, userId, targetUserId, resourceType, resourceId, metadata, severity = 'LOW', req } = params;
  
  const entry = {
    action,
    userId,
    targetUserId,
    resourceType,
    resourceId,
    metadata: metadata || {},
    severity,
    ipAddress: req?.ip,
    userAgent: req?.headers['user-agent'],
    timestamp: new Date(),
  };
  
  // Log to application logger
  logger.info('Audit log', entry);
  
  // Store in database
  try {
    await prisma.auditLog.create({ data: entry });
  } catch (error) {
    logger.error('Failed to create audit log', { error, entry });
  }
  
  // Alert on critical events
  if (severity === 'CRITICAL') {
    await sendSecurityAlert(entry);
  }
}

// Middleware to automatically log admin actions
export function auditAdminAction(action: AuditAction, options?: {
  getTargetUserId?: (req: Request) => string | undefined;
  getResourceId?: (req: Request) => string | undefined;
}) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const originalJson = res.json;
    
    res.json = function(body) {
      // Log after response is sent
      const user = (req as any).user;
      
      logAudit({
        action,
        userId: user?.userId,
        targetUserId: options?.getTargetUserId?.(req),
        resourceId: options?.getResourceId?.(req),
        metadata: {
          body: req.body,
          params: req.params,
          success: res.statusCode < 400,
          responseStatus: res.statusCode,
        },
        severity: res.statusCode >= 400 ? 'MEDIUM' : 'LOW',
        req,
      });
      
      return originalJson.call(this, body);
    };
    
    next();
  };
}

// Security alert function
async function sendSecurityAlert(entry: any) {
  // TODO: Integrate with PagerDuty, Slack, or email
  logger.error('SECURITY ALERT', entry);
}
```

#### Phase 2: Database Schema

**Add to `apps/api/prisma/schema.prisma`:**

```prisma
model AuditLog {
  id           String   @id @default(uuid())
  action       String
  userId       String?
  targetUserId String?
  resourceType String?
  resourceId   String?
  metadata     Json?
  severity     String   @default('LOW')
  ipAddress    String?
  userAgent    String?
  timestamp    DateTime @default(now())
  
  @@index([action, timestamp])
  @@index([userId, timestamp])
  @@index([severity, timestamp])
  @@map("audit_logs")
}
```

#### Phase 3: Apply to Routes

**Example in `apps/api/src/routes/admin.ts`:**

```typescript
import { logAudit, AuditAction, auditAdminAction } from '../lib/audit';

// Update user status with audit logging
router.patch('/users/:id/status',
  authenticate,
  requireRole(UserRole.ADMIN),
  preventSelfModification('id', ['status', 'role']),
  asyncHandler(async (req: any, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    const user = await prisma.user.update({
      where: { id },
      data: { status },
      select: { id: true, email: true, status: true },
    });
    
    // Log admin action
    await logAudit({
      action: AuditAction.USER_STATUS_CHANGED,
      userId: req.user.userId,
      targetUserId: id,
      resourceType: 'USER',
      resourceId: id,
      metadata: { newStatus: status },
      severity: 'MEDIUM',
      req,
    });
    
    res.json({ user });
  })
);
```

---

## 7. Data Protection Strategy

### 7.1 PII Handling

```mermaid
flowchart LR
    A[PII Data] --> B{Storage}
    B --> C[Encryption at Rest]
    B --> D[Field-Level Encryption]
    
    E[Access] --> F{Role?}
    F -->|Admin| G[Full Access]
    F -->|User| H[Own Data Only]
    F -->|Public| I[Masked/None]
    
    J[Export] --> K[Anonymization]
    K --> L[Pseudonymization]
```

### 7.2 Implementation Plan

#### Phase 1: PII Encryption Service

**File: `apps/api/src/lib/encryption.ts`**

```typescript
import crypto from 'crypto';
import { env } from './env';

const ALGORITHM = 'aes-256-gcm';
const KEY = crypto.scryptSync(env.ENCRYPTION_KEY!, 'salt', 32);

export function encrypt(text: string): { encrypted: string; authTag: string; iv: string } {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  
  let encrypted = cipher.update(text, 'utf-8', 'hex');
  encrypted += cipher.final('hex');
  
  return {
    encrypted,
    authTag: cipher.getAuthTag().toString('hex'),
    iv: iv.toString('hex'),
  };
}

export function decrypt(encrypted: string, authTag: string, iv: string): string {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    KEY,
    Buffer.from(iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(authTag, 'hex'));
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf-8');
  decrypted += decipher.final('utf-8');
  
  return decrypted;
}

// PII masking for logs
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  const maskedLocal = local.slice(0, 2) + '***';
  return `${maskedLocal}@${domain}`;
}

export function maskPhone(phone: string): string {
  return phone.slice(-4).padStart(phone.length, '*');
}

export function maskIdentityNumber(id: string): string {
  return id.slice(0, 3) + '*****' + id.slice(-2);
}
```

#### Phase 2: Prisma Middleware for Encryption

**File: `apps/api/src/lib/prisma.ts`**

```typescript
import { PrismaClient } from '@prisma/client';
import { encrypt, decrypt } from './encryption';

const prisma = new PrismaClient();

// Fields to encrypt
const ENCRYPTED_FIELDS: Record<string, string[]> = {
  kycSubmission: ['identityNumber', 'taxNumber'],
};

prisma.$use(async (params, next) => {
  const fields = ENCRYPTED_FIELDS[params.model];
  if (!fields) return next(params);
  
  // Encrypt on create/update
  if (['create', 'update', 'upsert'].includes(params.action)) {
    const data = params.args.data;
    for (const field of fields) {
      if (data[field]) {
        const encrypted = encrypt(data[field]);
        data[field] = JSON.stringify(encrypted);
      }
    }
  }
  
  const result = await next(params);
  
  // Decrypt on read
  if (result && ['findUnique', 'findFirst', 'findMany'].includes(params.action)) {
    const decryptRecord = (record: any) => {
      for (const field of fields) {
        if (record[field]) {
          try {
            const parsed = JSON.parse(record[field]);
            record[field] = decrypt(parsed.encrypted, parsed.authTag, parsed.iv);
          } catch {
            // Field might not be encrypted yet
          }
        }
      }
    };
    
    if (Array.isArray(result)) {
      result.forEach(decryptRecord);
    } else {
      decryptRecord(result);
    }
  }
  
  return result;
});

export { prisma };
```

#### Phase 3: Secure Data Export

**File: `apps/api/src/lib/dataExport.ts`**

```typescript
export function anonymizeUserData(user: any): any {
  return {
    ...user,
    email: `user_${user.id}@anonymized.local`,
    firstName: 'Anonymized',
    lastName: 'User',
    phone: null,
    kycSubmission: user.kycSubmission ? {
      ...user.kycSubmission,
      identityNumber: 'ANONYMIZED',
      taxNumber: 'ANONYMIZED',
      address: 'ANONYMIZED',
    } : null,
  };
}
```

---

## 8. Deployment & Testing Checklist

### 8.1 Pre-Deployment Checklist

#### Environment Configuration
- [ ] All environment variables validated at startup
- [ ] JWT secrets are 32+ characters, randomly generated
- [ ] Database uses SSL connections in production
- [ ] Redis configured with AUTH password
- [ ] S3 bucket has private ACL, encryption enabled
- [ ] Stripe webhook secrets configured

#### Security Headers
- [ ] Helmet.js configured with strict CSP
- [ ] CORS whitelist configured
- [ ] HSTS enabled
- [ ] X-Content-Type-Options: nosniff
- [ ] X-Frame-Options: DENY

```typescript
// Security headers middleware
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", process.env.NEXT_PUBLIC_API_URL],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));
```

### 8.2 Testing Strategy

#### Unit Tests
```typescript
// Security utility tests
describe('Security Utilities', () => {
  test('encrypt/decrypt roundtrip', () => {
    const text = 'sensitive data';
    const encrypted = encrypt(text);
    const decrypted = decrypt(encrypted.encrypted, encrypted.authTag, encrypted.iv);
    expect(decrypted).toBe(text);
  });
  
  test('sanitizes path traversal', () => {
    const malicious = '../../../etc/passwd';
    expect(() => sanitizeFilename(malicious)).toThrow();
  });
});
```

#### Integration Tests
```typescript
// API security tests
describe('API Security', () => {
  test('rejects SQL injection in search', async () => {
    const res = await request(app)
      .get('/api/listings?sortBy=$where')
      .expect(400);
  });
  
  test('enforces rate limits', async () => {
    // Make 21 requests (limit is 20)
    for (let i = 0; i < 21; i++) {
      await request(app).post('/api/auth/login');
    }
    
    const res = await request(app).post('/api/auth/login');
    expect(res.status).toBe(429);
  });
});
```

#### Penetration Testing Checklist
- [ ] OWASP Top 10 vulnerabilities
- [ ] JWT security (algorithm confusion, none algorithm)
- [ ] File upload bypass attempts
- [ ] Payment flow manipulation
- [ ] Privilege escalation attempts
- [ ] Session fixation
- [ ] CSRF attacks
- [ ] Clickjacking

### 8.3 Monitoring & Alerting

#### Security Metrics to Track
```typescript
// Metrics for monitoring
interface SecurityMetrics {
  failedLoginAttempts: number;
  rateLimitHits: number;
  validationFailures: number;
  unauthorizedAccessAttempts: number;
  suspiciousFileUploads: number;
  paymentFailures: number;
  webhookSignatureFailures: number;
}
```

#### Alert Thresholds
| Metric | Warning | Critical |
|--------|---------|----------|
| Failed logins / 5min | 10 | 50 |
| Rate limit hits / min | 100 | 500 |
| Validation failures / min | 50 | 200 |
| Unauthorized access / min | 5 | 20 |
| Payment failures / hour | 10 | 50 |

---

## 9. Implementation Timeline

| Phase | Duration | Tasks |
|-------|----------|-------|
| Week 1 | 5 days | Environment validation, Input validation hardening |
| Week 2 | 5 days | Auth hardening, Rate limiting |
| Week 3 | 5 days | File upload security, Payment security |
| Week 4 | 5 days | Audit logging, Data protection |
| Week 5 | 5 days | Testing, Documentation, Deployment |

---

## 10. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Credential stuffing | High | High | Rate limiting, MFA, breach detection |
| Payment fraud | Medium | High | Server-side validation, idempotency |
| Data breach | Low | Critical | Encryption, least privilege, monitoring |
| File upload attack | Medium | Medium | Magic numbers, sandboxing, AV scanning |
| Privilege escalation | Low | High | Ownership checks, audit logging |
