'use client';

import React, { useCallback, useState } from 'react';
import { useDropzone, FileRejection } from 'react-dropzone';
import { Upload, X, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface UploadedFile {
  filename: string;
  originalName: string;
  url: string;
  size: number;
  type: string;
  documentType: string;
}

interface KycDocumentUploadProps {
  documentType: string;
  documentLabel: string;
  description?: string;
  required?: boolean;
  acceptedFiles?: string;
  maxFiles?: number;
  onUpload: (files: UploadedFile[]) => void;
  onRemove?: (filename: string) => void;
  value?: UploadedFile[];
  apiUrl?: string;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = {
  'image/*': ['.jpg', '.jpeg', '.png'],
  'application/pdf': ['.pdf'],
};

export function KycDocumentUpload({
  documentType,
  documentLabel,
  description,
  required = false,
  maxFiles = 1,
  onUpload,
  onRemove,
  value = [],
  apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
}: KycDocumentUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>(value);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const uploadFiles = async (files: File[]): Promise<void> => {
    setUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('documents', file);
      });
      formData.append('documentType', documentType);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await fetch(`${apiUrl}/api/kyc/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Dosya yüklenirken bir hata oluştu');
      }

      const data = await response.json();
      const newFiles = [...uploadedFiles, ...data.files];
      setUploadedFiles(newFiles);
      onUpload(data.files);
    } catch (err: unknown) {
      setError((err as Error).message || 'Dosya yüklenirken bir hata oluştu');
    } finally {
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 500);
    }
  };

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      if (rejectedFiles.length > 0) {
        const errors = rejectedFiles.map((file) => {
          if (file.file.size > MAX_FILE_SIZE) {
            return `${file.file.name}: Dosya boyutu 5MB'dan büyük olamaz`;
          }
          return `${file.file.name}: Geçersiz dosya tipi`;
        });
        setError(errors.join(', '));
        return;
      }

      if (acceptedFiles.length === 0) return;

      // Check if adding new files would exceed maxFiles
      if (uploadedFiles.length + acceptedFiles.length > maxFiles) {
        setError(`En fazla ${maxFiles} dosya yükleyebilirsiniz`);
        return;
      }

      uploadFiles(acceptedFiles);
    },
    [uploadedFiles, maxFiles, onUpload]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxSize: MAX_FILE_SIZE,
    maxFiles,
    disabled: uploading || uploadedFiles.length >= maxFiles,
  });

  const handleRemove = async (filename: string) => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      
      const response = await fetch(`${apiUrl}/api/kyc/upload/${filename}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!response.ok) {
        throw new Error('Dosya silinirken bir hata oluştu');
      }

      const updatedFiles = uploadedFiles.filter((f) => f.filename !== filename);
      setUploadedFiles(updatedFiles);
      onRemove?.(filename);
    } catch (err: unknown) {
      setError((err as Error).message);
    }
  };

  const isComplete = !required || uploadedFiles.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h4 className="font-medium text-sm">
            {documentLabel}
            {required && <span className="text-red-500 ml-1">*</span>}
          </h4>
          {description && (
            <p className="text-xs text-muted-foreground mt-1">{description}</p>
          )}
        </div>
        {isComplete && uploadedFiles.length > 0 && (
          <CheckCircle2 className="h-5 w-5 text-green-500" />
        )}
      </div>

      {/* Uploaded Files List */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-2">
          {uploadedFiles.map((file) => (
            <Card key={file.filename} className="p-3 flex items-center gap-3">
              {file.type.startsWith('image/') ? (
                <div className="relative h-12 w-12 rounded-md overflow-hidden bg-gray-100 flex-shrink-0">
                  <img
                    src={file.url}
                    alt={file.originalName}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-12 w-12 rounded-md bg-red-50 flex items-center justify-center flex-shrink-0">
                  <FileText className="h-6 w-6 text-red-500" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.originalName}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRemove(file.filename)}
                disabled={uploading}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Area */}
      {uploadedFiles.length < maxFiles && (
        <div
          {...getRootProps()}
          className={cn(
            'border-2 border-dashed rounded-lg p-6 transition-colors cursor-pointer',
            'hover:border-primary/50 hover:bg-primary/5',
            isDragActive && 'border-primary bg-primary/10',
            isDragReject && 'border-red-500 bg-red-50',
            uploading && 'opacity-50 cursor-not-allowed',
            uploadedFiles.length >= maxFiles && 'opacity-50 cursor-not-allowed'
          )}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-2 text-center">
            <Upload className="h-8 w-8 text-muted-foreground" />
            <div className="space-y-1">
              <p className="text-sm font-medium">
                {isDragActive ? 'Dosyaları buraya bırakın' : 'Dosya yüklemek için tıklayın veya sürükleyin'}
              </p>
              <p className="text-xs text-muted-foreground">
                PDF, JPG veya PNG (max. 5MB)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Upload Progress */}
      {uploading && (
        <div className="space-y-2">
          <Progress value={uploadProgress} className="h-2" />
          <p className="text-xs text-center text-muted-foreground">
            Yükleniyor... {uploadProgress}%
          </p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
