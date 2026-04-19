import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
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
const MAGIC_NUMBERS: Record<string, Buffer[]> = {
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
export const sanitizeFilename = (filename: string): string => {
  // Extract and validate extension
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error('Invalid file extension');
  }

  // Get the base name without extension and path
  const basename = path.basename(filename, ext);
  
  // Sanitize: only allow alphanumeric, hyphens, and underscores
  // Remove any path traversal attempts (../, ..\, etc.)
  const sanitized = basename
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .replace(/^[.-]+/, ''); // Remove leading dots or hyphens
  
  // If sanitization removes everything, use a default name
  const safeBasename = sanitized.length > 0 ? sanitized : 'file';
  
  return `${safeBasename}${ext}`;
};

/**
 * Validates file content using magic numbers.
 * Checks the actual file content against known magic numbers.
 */
export const validateMagicNumber = (filepath: string): boolean => {
  const ext = path.extname(filepath).toLowerCase();
  const magicList = MAGIC_NUMBERS[ext];
  
  if (!magicList) {
    return false;
  }

  try {
    const fd = fs.openSync(filepath, 'r');
    const buffer = Buffer.alloc(8); // Read first 8 bytes
    fs.readSync(fd, buffer, 0, 8, 0);
    fs.closeSync(fd);

    // Check if buffer starts with any of the valid magic numbers for this extension
    return magicList.some(magic => {
      if (buffer.length < magic.length) return false;
      for (let i = 0; i < magic.length; i++) {
        if (buffer[i] !== magic[i]) return false;
      }
      return true;
    });
  } catch {
    return false;
  }
};

/**
 * Generates a secure random filename with validated extension.
 */
export const generateSecureFilename = (originalFilename: string): string => {
  const ext = path.extname(originalFilename).toLowerCase();
  
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error('Invalid file extension');
  }

  const uniqueId = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now();
  
  return `kyc-${timestamp}-${uniqueId}${ext}`;
};

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const kycDir = path.join(UPLOAD_DIR, 'kyc');
    if (!fs.existsSync(kycDir)) {
      fs.mkdirSync(kycDir, { recursive: true });
    }
    cb(null, kycDir);
  },
  filename: (req, file, cb) => {
    try {
      // Generate secure filename with validated extension
      const secureFilename = generateSecureFilename(file.originalname);
      cb(null, secureFilename);
    } catch (error) {
      cb(error as Error, '');
    }
  },
});

// File filter
const fileFilter: multer.Options['fileFilter'] = (req, file, cb) => {
  try {
    // First validate the extension is in whitelist
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return cb(new Error('Only PDF, JPG, JPEG, and PNG files are allowed'));
    }
    
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error('Invalid MIME type'));
    }
    
    cb(null, true);
  } catch (error) {
    cb(error as Error);
  }
};

// Multer upload configuration
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 5, // Max 5 files per upload
  },
});

// File validation middleware with magic number validation
export const validateFileUpload = (req: any, res: any, next: any) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'At least one file must be uploaded' });
  }

  // Validate magic numbers for each uploaded file
  const files = Array.isArray(req.files) ? req.files : [req.file];
  for (const file of files) {
    if (file && file.path) {
      if (!validateMagicNumber(file.path)) {
        // Delete the invalid file
        try {
          fs.unlinkSync(file.path);
        } catch {
          // Ignore cleanup errors
        }
        return res.status(400).json({ error: 'File content does not match the declared file type' });
      }
    }
  }

  next();
};

// Get file URL (for local development)
export const getFileUrl = (filename: string): string => {
  const baseUrl = process.env.API_URL || 'http://localhost:3001';
  return `${baseUrl}/uploads/kyc/${filename}`;
};

// Delete file
export const deleteFile = (filename: string): void => {
  const filepath = path.join(UPLOAD_DIR, 'kyc', filename);
  if (fs.existsSync(filepath)) {
    fs.unlinkSync(filepath);
  }
};

// Get file metadata
export const getFileMetadata = (filepath: string) => {
  const stats = fs.statSync(filepath);
  return {
    size: stats.size,
    createdAt: stats.birthtime,
    modifiedAt: stats.mtime,
  };
};
