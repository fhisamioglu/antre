'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { User, Camera, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AvatarUploadProps {
  currentAvatar?: string;
  onUpload?: (file: File) => Promise<void>;
  size?: 'sm' | 'md' | 'lg';
}

export function AvatarUpload({ currentAvatar, onUpload, size = 'md' }: AvatarUploadProps) {
  const [isHovering, setIsHovering] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const sizeClasses = {
    sm: 'h-16 w-16',
    md: 'h-24 w-24',
    lg: 'h-32 w-32',
  };

  const iconSizes = {
    sm: 'h-6 w-6',
    md: 'h-10 w-10',
    lg: 'h-14 w-14',
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Lütfen bir görsel dosyası seçin.');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Dosya boyutu 5MB\'dan küçük olmalıdır.');
      return;
    }

    if (onUpload) {
      setIsUploading(true);
      try {
        await onUpload(file);
      } catch (error) {
        console.error('Upload failed:', error);
        alert('Avatar yüklenirken bir hata oluştu.');
      } finally {
        setIsUploading(false);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={handleClick}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        disabled={isUploading}
        className={cn(
          'relative rounded-full overflow-hidden transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          sizeClasses[size],
          !currentAvatar && 'bg-primary/10',
          isHovering && 'ring-2 ring-primary ring-offset-2'
        )}
      >
        {currentAvatar ? (
          <img
            src={currentAvatar}
            alt="Profil fotoğrafı"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <User className={cn('text-primary', iconSizes[size])} />
          </div>
        )}

        {/* Overlay */}
        <div
          className={cn(
            'absolute inset-0 flex items-center justify-center bg-black/50 transition-opacity duration-200',
            isHovering ? 'opacity-100' : 'opacity-0'
          )}
        >
          {isUploading ? (
            <Loader2 className="h-6 w-6 text-white animate-spin" />
          ) : (
            <Camera className="h-6 w-6 text-white" />
          )}
        </div>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleClick}
        disabled={isUploading}
      >
        {isUploading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Yükleniyor...
          </>
        ) : (
          <>
            <Camera className="mr-2 h-4 w-4" />
            {currentAvatar ? 'Değiştir' : 'Fotoğraf Ekle'}
          </>
        )}
      </Button>

      <p className="text-xs text-muted-foreground text-center">
        JPG, PNG veya GIF<br />Max 5MB
      </p>
    </div>
  );
}
