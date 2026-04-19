import { Request, Response, NextFunction } from 'express';
import { JWTPayload, UserRole } from '../types';
export interface AuthenticatedRequest extends Request {
    user: JWTPayload;
}
/**
 * Main authentication middleware
 * Validates JWT token and attaches user to request
 */
export declare const authenticate: (req: Request, res: Response, next: NextFunction) => void;
/**
 * Role-based access control middleware
 * @param roles - Array of allowed roles
 */
export declare const requireRole: (...roles: UserRole[]) => (req: Request, res: Response, next: NextFunction) => void;
/**
 * Optional authentication middleware
 * Attaches user to request if token is valid, but doesn't require it
 */
export declare const optionalAuth: (req: Request, res: Response, next: NextFunction) => void;
/**
 * Token blacklist helper functions
 * Uncomment and implement when Redis is available
 */
export declare const requireAuth: (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map