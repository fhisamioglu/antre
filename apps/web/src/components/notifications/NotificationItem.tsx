'use client';

import { useRouter } from 'next/navigation';
import { Notification } from '@/types';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from '@/lib/utils';
import {
  Bell,
  CheckCircle,
  XCircle,
  FileText,
  CreditCard,
  UserCheck,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  offer_received: Bell,
  offer_accepted: CheckCircle,
  offer_rejected: XCircle,
  offer_withdrawn: XCircle,
  kyc_status_change: UserCheck,
  kyc_submitted: FileText,
  payment_completed: CreditCard,
  payment_failed: AlertCircle,
  listing_approved: CheckCircle,
  listing_rejected: XCircle,
  listing_published: CheckCircle,
  message_received: MessageSquare,
};

export function NotificationItem({ notification, onMarkAsRead }: NotificationItemProps) {
  const router = useRouter();

  const handleClick = () => {
    if (!notification.read) {
      onMarkAsRead(notification.id);
    }
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
  };

  const Icon = iconMap[notification.type] || Bell;
  const timeAgo = formatDistanceToNow(new Date(notification.createdAt));

  return (
    <button
      onClick={handleClick}
      className={cn(
        'w-full flex items-start gap-3 p-3 text-left transition-colors hover:bg-muted rounded-lg',
        !notification.read && 'bg-muted/50'
      )}
    >
      <div
        className={cn(
          'flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center',
          !notification.read
            ? 'bg-primary/10 text-primary'
            : 'bg-muted text-muted-foreground'
        )}
      >
        <Icon className="h-4 w-4" />
      </div>

      <div className="flex-1 min-w-0">
        <p
          className={cn(
            'text-sm font-medium leading-none mb-1',
            !notification.read && 'text-foreground'
          )}
        >
          {notification.title}
        </p>
        <p className="text-sm text-muted-foreground line-clamp-2 mb-1">
          {notification.message}
        </p>
        <p className="text-xs text-muted-foreground">{timeAgo}</p>
      </div>

      {!notification.read && (
        <div className="flex-shrink-0 w-2 h-2 rounded-full bg-primary mt-2" />
      )}
    </button>
  );
}
