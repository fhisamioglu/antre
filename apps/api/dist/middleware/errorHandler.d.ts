import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
export interface ApiError extends Error {
    statusCode?: number;
    code?: string;
}
export declare const errorHandler: (err: ApiError | ZodError, req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const asyncHandler: (fn: (...args: any[]) => Promise<any>) => (req: any, res: any, next: any) => void;
//# sourceMappingURL=errorHandler.d.ts.map