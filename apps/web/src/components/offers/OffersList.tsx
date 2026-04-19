'use client';

import { useState } from 'react';
import { OfferCard } from './OfferCard';
import { Offer, OfferStatus } from '@/types';
import { offersApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Inbox } from 'lucide-react';

interface OffersListProps {
  offers: Offer[];
  viewMode: 'buyer' | 'seller';
  onUpdate?: () => void;
}

export function OffersList({ offers, viewMode, onUpdate }: OffersListProps) {
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const handleAccept = async (offerId: string) => {
    setIsLoading(offerId);
    try {
      await offersApi.respond(offerId, 'ACCEPTED');
      onUpdate?.();
    } catch (error) {
      console.error('Failed to accept offer:', error);
    } finally {
      setIsLoading(null);
    }
  };

  const handleReject = async (offerId: string) => {
    setIsLoading(offerId);
    try {
      await offersApi.respond(offerId, 'REJECTED');
      onUpdate?.();
    } catch (error) {
      console.error('Failed to reject offer:', error);
    } finally {
      setIsLoading(null);
    }
  };

  const handleWithdraw = async (offerId: string) => {
    setIsLoading(offerId);
    try {
      await offersApi.withdraw(offerId);
      onUpdate?.();
    } catch (error) {
      console.error('Failed to withdraw offer:', error);
    } finally {
      setIsLoading(null);
    }
  };

  const filterOffers = (status: OfferStatus | 'ALL') => {
    if (status === 'ALL') return offers;
    return offers.filter((offer) => offer.status === status);
  };

  const getStatusCounts = () => {
    return {
      ALL: offers.length,
      PENDING: offers.filter((o) => o.status === OfferStatus.PENDING).length,
      ACCEPTED: offers.filter((o) => o.status === OfferStatus.ACCEPTED).length,
      REJECTED: offers.filter((o) => o.status === OfferStatus.REJECTED).length,
    };
  };

  const counts = getStatusCounts();

  if (offers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Inbox className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Henüz Teklif Yok</h3>
        <p className="text-muted-foreground max-w-sm">
          {viewMode === 'seller'
            ? 'İlanlarınıza henüz teklif gelmemiş. İlanlarınızı güncel tutarak daha fazla görünürlük elde edebilirsiniz.'
            : 'Henüz teklif yapmadınız. İlgi çekici işletmeler keşfedin ve tekliflerinizi gönderin.'}
        </p>
      </div>
    );
  }

  return (
    <Tabs defaultValue="ALL" className="w-full">
      <TabsList className="mb-6">
        <TabsTrigger value="ALL">
          Tümü ({counts.ALL})
        </TabsTrigger>
        <TabsTrigger value="PENDING">
          Bekleyen ({counts.PENDING})
        </TabsTrigger>
        <TabsTrigger value="ACCEPTED">
          Kabul Edilen ({counts.ACCEPTED})
        </TabsTrigger>
        <TabsTrigger value="REJECTED">
          Reddedilen ({counts.REJECTED})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="ALL" className="mt-0">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filterOffers('ALL').map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              viewMode={viewMode}
              onAccept={() => handleAccept(offer.id)}
              onReject={() => handleReject(offer.id)}
              onWithdraw={() => handleWithdraw(offer.id)}
              isLoading={isLoading === offer.id}
            />
          ))}
        </div>
      </TabsContent>

      <TabsContent value="PENDING" className="mt-0">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filterOffers(OfferStatus.PENDING).map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              viewMode={viewMode}
              onAccept={() => handleAccept(offer.id)}
              onReject={() => handleReject(offer.id)}
              onWithdraw={() => handleWithdraw(offer.id)}
              isLoading={isLoading === offer.id}
            />
          ))}
        </div>
      </TabsContent>

      <TabsContent value="ACCEPTED" className="mt-0">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filterOffers(OfferStatus.ACCEPTED).map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              viewMode={viewMode}
            />
          ))}
        </div>
      </TabsContent>

      <TabsContent value="REJECTED" className="mt-0">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filterOffers(OfferStatus.REJECTED).map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              viewMode={viewMode}
            />
          ))}
        </div>
      </TabsContent>
    </Tabs>
  );
}
