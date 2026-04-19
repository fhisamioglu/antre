'use client';

import { NotificationDropdown } from './NotificationDropdown';
import { cn } from '@/lib/utils';

interface NotificationBellProps {
  className?: string;
}

export function NotificationBell({ className }: NotificationBellProps) {
  return <NotificationDropdown className={className} />;
}

export { NotificationDropdown };
