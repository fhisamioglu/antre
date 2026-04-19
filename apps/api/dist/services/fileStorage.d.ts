import multer from 'multer';
/**
 * Sanitizes a filename to prevent path traversal and other attacks.
 * Only allows alphanumeric characters, hyphens, and underscores.
 * Preserves the original extension after validation.
 */
export declare const sanitizeFilename: (filename: string) => string;
/**
 * Validates file content using magic numbers.
 * Checks the actual file content against known magic numbers.
 */
export declare const validateMagicNumber: (filepath: string) => boolean;
/**
 * Generates a secure random filename with validated extension.
 */
export declare const generateSecureFilename: (originalFilename: string) => string;
export declare const upload: multer.Multer;
export declare const validateFileUpload: (req: any, res: any, next: any) => any;
export declare const getFileUrl: (filename: string) => string;
export declare const deleteFile: (filename: string) => void;
export declare const getFileMetadata: (filepath: string) => {
    size: number;
    createdAt: Date;
    modifiedAt: Date;
};
//# sourceMappingURL=fileStorage.d.ts.map