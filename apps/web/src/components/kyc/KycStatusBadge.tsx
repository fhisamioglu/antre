import React from 'react';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle, 
  HelpCircle,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type KycStatus = 'NOT_STARTED' | 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED';

interface KycStatusBadgeProps {
  status: KycStatus;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const statusConfig: Record<KycStatus, {
  label: string;
  color: string;
  bgColor: string;
  icon: React.ElementType;
  description: string;
}> = {
  NOT_STARTED: {
    label: 'Başlanmadı',
    color: 'text-gray-600',
    bgColor: 'bg-gray-100',
    icon: HelpCircle,
    description: 'Kimlik doğrulama işlemini başlatmadınız',
  },
  PENDING: {
    label: 'Bekliyor',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-100',
    icon: Clock,
    description: 'Başvurunuz incelenmeyi bekliyor',
  },
  IN_REVIEW: {
    label: 'İnceleniyor',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
    icon: Loader2,
    description: 'Başvurunuz şu anda inceleniyor',
  },
  APPROVED: {
    label: 'Onaylandı',
    color: 'text-green-700',
    bgColor: 'bg-green-100',
    icon: CheckCircle2,
    description: 'Kimlik doğrulamanız onaylandı',
  },
  REJECTED: {
    label: 'Reddedildi',
    color: 'text-red-700',
    bgColor: 'bg-red-100',
    icon: XCircle,
    description: 'Başvurunuz reddedildi, lütfen tekrar deneyin',
  },
};

const sizeConfig = {
  sm: {
    badge: 'text-xs px-2 py-0.5',
    icon: 'h-3 w-3',
  },
  md: {
    badge: 'text-sm px-2.5 py-0.5',
    icon: 'h-4 w-4',
  },
  lg: {
    badge: 'text-base px-3 py-1',
    icon: 'h-5 w-5',
  },
};

export function KycStatusBadge({ 
  status, 
  showLabel = true, 
  size = 'md',
  className 
}: KycStatusBadgeProps) {
  const config = statusConfig[status];
  const sizeStyles = sizeConfig[size];
  const Icon = config.icon;

  return (
    <Badge
      variant="secondary"
      className={cn(
        config.bgColor,
        config.color,
        'border-0 font-medium flex items-center gap-1.5',
        sizeStyles.badge,
        className
      )}
    >
      <Icon className={cn(sizeStyles.icon, status === 'IN_REVIEW' && 'animate-spin')} />
      {showLabel && config.label}
    </Badge>
  );
}

interface KycStatusCardProps {
  status: KycStatus;
  adminNotes?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  className?: string;
}

export function KycStatusCard({
  status,
  adminNotes,
  submittedAt,
  reviewedAt,
  className,
}: KycStatusCardProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  const formatDate = (date: string | null) => {
    if (!date) return null;
    return new Date(date).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className={cn('rounded-lg border p-4', className)}>
      <div className="flex items-start gap-4">
        <div className={cn(
          'rounded-full p-2',
          config.bgColor
        )}>
          <Icon className={cn('h-6 w-6', config.color, status === 'IN_REVIEW' && 'animate-spin')} />
        </div>
        <div className="flex-1 space-y-1">
          <h4 className={cn('font-semibold', config.color)}>
            {config.label}
          </h4>
          <p className="text-sm text-muted-foreground">
            {config.description}
          </p>
          
          {/* Timeline */}
          <div className="mt-3 space-y-1 text-sm">
            {submittedAt && (
              <p className="text-muted-foreground">
                <span className="font-medium">Gönderim:</span> {formatDate(submittedAt)}
              </p>
            )}
            {reviewedAt && (
              <p className="text-muted-foreground">
                <span className="font-medium">İnceleme:</span> {formatDate(reviewedAt)}
              </p>
            )}
          </div>

          {/* Admin Notes for Rejected Status */}
          {status === 'REJECTED' && adminNotes && (
            <div className="mt-3 p-3 bg-red-50 rounded-md border border-red-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-red-800">Reddetme Nedeni</p>
                  <p className="text-sm text-red-700 mt-1">{adminNotes}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface KycRequiredPromptProps {
  onStart: () => void;
  className?: string;
}

export function KycRequiredPrompt({ onStart, className }: KycRequiredPromptProps) {
  return (
    <div className={cn('rounded-lg border border-yellow-200 bg-yellow-50 p-4', className)}>
      <div className="flex items-start gap-4">
        <div className="rounded-full p-2 bg-yellow-100">
          <AlertCircle className="h-5 w-5 text-yellow-700" />
        </div>
        <div className="flex-1 space-y-2">
          <h4 className="font-semibold text-yellow-800">
            Kimlik Doğrulama Gerekli
          </h4>
          <p className="text-sm text-yellow-700">
            İlan yayınlamak ve teklif vermek için kimlik doğrulama işlemini tamamlamanız gerekmektedir. 
            Bu işlem genellikle 1-2 iş günü sürmektedir.
          </p>
          <button
            onClick={onStart}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white text-sm font-medium rounded-md transition-colors"
          >
            Kimlik Doğrulamayı Başlat
          </button>
        </div>
      </div>
    </div>
  );
}
