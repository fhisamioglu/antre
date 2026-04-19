"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFileMetadata = exports.deleteFile = exports.getFileUrl = exports.validateFileUpload = exports.upload = exports.generateSecureFilename = exports.validateMagicNumber = exports.sanitizeFilename = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const crypto_1 = __importDefault(require("crypto"));
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
// Ensure upload directory exists
if (!fs_1.default.existsSync(UPLOAD_DIR)) {
    fs_1.default.mkdirSync(UPLOAD_DIR, { recursive: true });
}
// Allowed file types
const ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'application/pdf',
];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf'];
// Magic numbers for file type validation
const MAGIC_NUMBERS = {
    '.jpg': [Buffer.from([0xFF, 0xD8, 0xFF])],
    '.jpeg': [Buffer.from([0xFF, 0xD8, 0xFF])],
    '.png': [Buffer.from([0x89, 0x50, 0x4E, 0x47])],
    '.pdf': [Buffer.from([0x25, 0x50, 0x44, 0x46])], // %PDF
};
/**
 * Sanitizes a filename to prevent path traversal and other attacks.
 * Only allows alphanumeric characters, hyphens, and underscores.
 * Preserves the original extension after validation.
 */
const sanitizeFilename = (filename) => {
    // Extract and validate extension
    const ext = path_1.default.extname(filename).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
        throw new Error('Invalid file extension');
    }
    // Get the base name without extension and path
    const basename = path_1.default.basename(filename, ext);
    // Sanitize: only allow alphanumeric, hyphens, and underscores
    // Remove any path traversal attempts (../, ..\, etc.)
    const sanitized = basename
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .replace(/^[.-]+/, ''); // Remove leading dots or hyphens
    // If sanitization removes everything, use a default name
    const safeBasename = sanitized.length > 0 ? sanitized : 'file';
    return `${safeBasename}${ext}`;
};
exports.sanitizeFilename = sanitizeFilename;
/**
 * Validates file content using magic numbers.
 * Checks the actual file content against known magic numbers.
 */
const validateMagicNumber = (filepath) => {
    const ext = path_1.default.extname(filepath).toLowerCase();
    const magicList = MAGIC_NUMBERS[ext];
    if (!magicList) {
        return false;
    }
    try {
        const fd = fs_1.default.openSync(filepath, 'r');
        const buffer = Buffer.alloc(8); // Read first 8 bytes
        fs_1.default.readSync(fd, buffer, 0, 8, 0);
        fs_1.default.closeSync(fd);
        // Check if buffer starts with any of the valid magic numbers for this extension
        return magicList.some(magic => {
            if (buffer.length < magic.length)
                return false;
            for (let i = 0; i < magic.length; i++) {
                if (buffer[i] !== magic[i])
                    return false;
            }
            return true;
        });
    }
    catch {
        return false;
    }
};
exports.validateMagicNumber = validateMagicNumber;
/**
 * Generates a secure random filename with validated extension.
 */
const generateSecureFilename = (originalFilename) => {
    const ext = path_1.default.extname(originalFilename).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
        throw new Error('Invalid file extension');
    }
    const uniqueId = crypto_1.default.randomBytes(16).toString('hex');
    const timestamp = Date.now();
    return `kyc-${timestamp}-${uniqueId}${ext}`;
};
exports.generateSecureFilename = generateSecureFilename;
// Storage configuration
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        const kycDir = path_1.default.join(UPLOAD_DIR, 'kyc');
        if (!fs_1.default.existsSync(kycDir)) {
            fs_1.default.mkdirSync(kycDir, { recursive: true });
        }
        cb(null, kycDir);
    },
    filename: (req, file, cb) => {
        try {
            // Generate secure filename with validated extension
            const secureFilename = (0, exports.generateSecureFilename)(file.originalname);
            cb(null, secureFilename);
        }
        catch (error) {
            cb(error, '');
        }
    },
});
// File filter
const fileFilter = (req, file, cb) => {
    try {
        // First validate the extension is in whitelist
        const ext = path_1.default.extname(file.originalname).toLowerCase();
        if (!ALLOWED_EXTENSIONS.includes(ext)) {
            return cb(new Error('Only PDF, JPG, JPEG, and PNG files are allowed'));
        }
        if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
            return cb(new Error('Invalid MIME type'));
        }
        cb(null, true);
    }
    catch (error) {
        cb(error);
    }
};
// Multer upload configuration
exports.upload = (0, multer_1.default)({
    storage,
    fileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 5, // Max 5 files per upload
    },
});
// File validation middleware with magic number validation
const validateFileUpload = (req, res, next) => {
    if (!req.files || req.files.length === 0) {
        return res.status(400).json({ error: 'At least one file must be uploaded' });
    }
    // Validate magic numbers for each uploaded file
    const files = Array.isArray(req.files) ? req.files : [req.file];
    for (const file of files) {
        if (file && file.path) {
            if (!(0, exports.validateMagicNumber)(file.path)) {
                // Delete the invalid file
                try {
                    fs_1.default.unlinkSync(file.path);
                }
                catch {
                    // Ignore cleanup errors
                }
                return res.status(400).json({ error: 'File content does not match the declared file type' });
            }
        }
    }
    next();
};
exports.validateFileUpload = validateFileUpload;
// Get file URL (for local development)
const getFileUrl = (filename) => {
    const baseUrl = process.env.API_URL || 'http://localhost:3001';
    return `${baseUrl}/uploads/kyc/${filename}`;
};
exports.getFileUrl = getFileUrl;
// Delete file
const deleteFile = (filename) => {
    const filepath = path_1.default.join(UPLOAD_DIR, 'kyc', filename);
    if (fs_1.default.existsSync(filepath)) {
        fs_1.default.unlinkSync(filepath);
    }
};
exports.deleteFile = deleteFile;
// Get file metadata
const getFileMetadata = (filepath) => {
    const stats = fs_1.default.statSync(filepath);
    return {
        size: stats.size,
        createdAt: stats.birthtime,
        modifiedAt: stats.mtime,
    };
};
exports.getFileMetadata = getFileMetadata;
//# sourceMappingURL=fileStorage.js.map