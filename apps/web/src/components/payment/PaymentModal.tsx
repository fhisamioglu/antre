'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ListingPaymentForm } from './ListingPaymentForm';
import { X } from 'lucide-react';

interface PaymentModalProps {
  listingId: string;
  listingTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

/**
 * Payment Modal Component
 * Opens a modal for payment processing
 */
export function PaymentModal({
  listingId,
  listingTitle,
  isOpen,
  onClose,
  onSuccess,
}: PaymentModalProps) {
  const handleSuccess = () => {
    onSuccess?.();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle>Ödeme</DialogTitle>
        </DialogHeader>
        <ListingPaymentForm
          listingId={listingId}
          listingTitle={listingTitle}
          onSuccess={handleSuccess}
          onCancel={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}

export default PaymentModal;
