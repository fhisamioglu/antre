import { Request, Response, NextFunction } from 'express';
export interface JWTPayload {
    userId: string;
    email: string;
    role: string;
}
export { AuthenticatedRequest } from '../middleware/auth';
export type AsyncRequestHandler<P = any, ResBody = any, ReqBody = any> = (req: Request<P, ResBody, ReqBody> & {
    user?: JWTPayload;
}, res: Response<ResBody>, next: NextFunction) => Promise<any>;
export declare enum UserRole {
    BUYER = "BUYER",
    SELLER = "SELLER",
    ADMIN = "ADMIN"
}
export declare enum ListingStatus {
    DRAFT = "DRAFT",
    PENDING_REVIEW = "PENDING_REVIEW",
    ACTIVE = "ACTIVE",
    UNDER_OFFER = "UNDER_OFFER",
    SOLD = "SOLD",
    DELISTED = "DELISTED",
    REJECTED = "REJECTED"
}
export declare enum OfferStatus {
    PENDING = "PENDING",
    ACCEPTED = "ACCEPTED",
    REJECTED = "REJECTED",
    WITHDRAWN = "WITHDRAWN",
    EXPIRED = "EXPIRED"
}
export declare enum KycStatus {
    NOT_STARTED = "NOT_STARTED",
    PENDING = "PENDING",
    IN_REVIEW = "IN_REVIEW",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED"
}
export declare enum PaymentStatus {
    PENDING = "PENDING",
    COMPLETED = "COMPLETED",
    FAILED = "FAILED",
    REFUNDED = "REFUNDED"
}
//# sourceMappingURL=index.d.ts.map