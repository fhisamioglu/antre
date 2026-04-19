'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { OfferStatusBadge } from './OfferStatusBadge';
import { Offer, OfferStatus } from '@/types';
import { Calendar, DollarSign, User, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OfferCardProps {
  offer: Offer;
  viewMode: 'buyer' | 'seller';
  onAccept?: () => void;
  onReject?: () => void;
  onWithdraw?: () => void;
  isLoading?: boolean;
  className?: string;
}

export function OfferCard({
  offer,
  viewMode,
  onAccept,
  onReject,
  onWithdraw,
  isLoading,
  className,
}: OfferCardProps) {
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: currency,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getDetailUrl = () => {
    if (viewMode === 'seller') {
      return `/dashboard/seller/offers/${offer.id}`;
    }
    return `/dashboard/buyer/offers/${offer.id}`;
  };

  const showActions = offer.status === OfferStatus.PENDING && !isLoading;

  return (
    <Card className={cn('hover:shadow-md transition-shadow', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <h3 className="font-semibold text-lg">
              {viewMode === 'seller' ? (
                <>
                  {offer.buyer?.firstName} {offer.buyer?.lastName}
                </>
              ) : (
                offer.listing?.title
              )}
            </h3>
            <OfferStatusBadge status={offer.status} />
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-primary">
              {formatAmount(offer.amount, offer.currency)}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="space-y-3">
          {viewMode === 'seller' && offer.listing && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" />
              <Link
                href={`/listings/${offer.listing.slug}`}
                className="hover:text-primary hover:underline"
              >
                {offer.listing.title}
              </Link>
            </div>
          )}

          {viewMode === 'buyer' && offer.buyer && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <User className="h-4 w-4" />
              <span>Satıcı</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Teklif Tarihi: {formatDate(offer.createdAt)}</span>
          </div>

          {offer.terms && (
            <div className="flex items-start gap-2 text-sm">
              <FileText className="h-4 w-4 mt-0.5" />
              <p className="line-clamp-2 text-muted-foreground">{offer.terms}</p>
            </div>
          )}

          {showActions && (
            <div className="flex gap-2 pt-3 border-t">
              {viewMode === 'seller' ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={onAccept}
                    disabled={isLoading}
                  >
                    Kabul Et
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={onReject}
                    disabled={isLoading}
                  >
                    Reddet
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={onWithdraw}
                  disabled={isLoading}
                >
                  Teklifi Geri Çek
                </Button>
              )}
            </div>
          )}

          <Link href={getDetailUrl()}>
            <Button variant="ghost" size="sm" className="w-full mt-2">
              Detayları Görüntüle
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
