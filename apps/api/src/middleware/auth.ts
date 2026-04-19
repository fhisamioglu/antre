import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWTPayload, UserRole } from '../types';

// Token blacklist for logged out tokens (in production, use Redis)
// const tokenBlacklist = new Set<string>();

export interface AuthenticatedRequest extends Request {
  user: JWTPayload;
}

/**
 * Validates JWT secret is configured
 * @throws Error if JWT_SECRET is not set
 */
const getJWTSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
};

/**
 * Adds security headers to the response
 */
const addSecurityHeaders = (res: Response): void => {
  // Prevent caching of authenticated responses
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy', "default-src 'self'");
};

/**
 * Validates token format
 * Expected format: "Bearer <token>"
 * @param authHeader - Authorization header value
 * @returns The token string or null if invalid
 */
const extractToken = (authHeader: string | undefined): string | null => {
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }

  // Check for Bearer prefix (case-insensitive)
  const parts = authHeader.split(' ');
  if (parts.length !== 2) {
    return null;
  }

  const [scheme, token] = parts;
  
  // Verify scheme is Bearer (case-insensitive)
  if (scheme.toLowerCase() !== 'bearer') {
    return null;
  }

  // Verify token is not empty and has valid format
  if (!token || token.length < 10) {
    return null;
  }

  return token;
};

/**
 * Main authentication middleware
 * Validates JWT token and attaches user to request
 */
export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  
  // Extract and validate token format
  const token = extractToken(authHeader);
  
  if (!token) {
    res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Authentication required. Please provide a valid Bearer token.'
    });
    return;
  }
  
  // Check if token is blacklisted (for logout functionality)
  // if (tokenBlacklist.has(token)) {
  //   res.status(401).json({ 
  //     error: 'Unauthorized',
  //     message: 'Token has been revoked. Please login again.'
  //   });
  //   return;
  // }
  
  try {
    // Verify token with explicit algorithm
    const decoded = jwt.verify(token, getJWTSecret(), {
      algorithms: ['HS256'], // Explicitly specify allowed algorithms
      issuer: process.env.JWT_ISSUER || 'antre-api',
      audience: process.env.JWT_AUDIENCE || 'antre-client',
    }) as JWTPayload;
    
    // Validate payload structure
    if (!decoded.userId || !decoded.email || !decoded.role) {
      res.status(401).json({ 
        error: 'Unauthorized',
        message: 'Invalid token payload.'
      });
      return;
    }
    
    // Attach user to request
    (req as AuthenticatedRequest).user = decoded;
    
    // Add security headers
    addSecurityHeaders(res);
    
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ 
        error: 'Unauthorized',
        message: 'Token has expired. Please login again.'
      });
      return;
    }
    
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ 
        error: 'Unauthorized',
        message: 'Invalid token. Please provide a valid authentication token.'
      });
      return;
    }
    
    res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Authentication failed.'
    });
  }
};

/**
 * Role-based access control middleware
 * @param roles - Array of allowed roles
 */
export const requireRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthenticatedRequest).user;
    
    if (!user) {
      res.status(401).json({ 
        error: 'Unauthorized',
        message: 'Authentication required.'
      });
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

/**
 * Optional authentication middleware
 * Attaches user to request if token is valid, but doesn't require it
 */
export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  const token = extractToken(authHeader);
  
  if (token) {
    try {
      const decoded = jwt.verify(token, getJWTSecret(), {
        algorithms: ['HS256'],
      }) as JWTPayload;
      
      if (decoded.userId && decoded.email && decoded.role) {
        (req as AuthenticatedRequest).user = decoded;
      }
    } catch {
      // Ignore invalid tokens for optional auth
    }
  }
  
  next();
};

/**
 * Token blacklist helper functions
 * Uncomment and implement when Redis is available
 */
// export const blacklistToken = (token: string): void => {
//   tokenBlacklist.add(token);
// };

// export const isTokenBlacklisted = (token: string): boolean => {
//   return tokenBlacklist.has(token);
// };

// Export authenticate as requireAuth for backward compatibility
export const requireAuth = authenticate;
