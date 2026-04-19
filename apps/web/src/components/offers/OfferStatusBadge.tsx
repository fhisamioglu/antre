import { Badge } from '@/components/ui/badge';
import { OfferStatus } from '@/types';

interface OfferStatusBadgeProps {
  status: OfferStatus;
  className?: string;
}

const statusConfig: Record<OfferStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  PENDING: {
    label: 'Bekliyor',
    variant: 'secondary',
  },
  ACCEPTED: {
    label: 'Kabul Edildi',
    variant: 'default',
  },
  REJECTED: {
    label: 'Reddedildi',
    variant: 'destructive',
  },
  WITHDRAWN: {
    label: 'Geri Çekildi',
    variant: 'outline',
  },
  EXPIRED: {
    label: 'Süresi Doldu',
    variant: 'outline',
  },
};

export function OfferStatusBadge({ status, className }: OfferStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}
