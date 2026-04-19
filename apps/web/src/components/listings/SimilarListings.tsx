'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { listingsApi } from '@/lib/api';
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';

interface Listing {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  askingPrice: number;
  industry: string;
  location: string;
  _count: {
    favorites: number;
  };
}

interface SimilarListingsProps {
  currentListingId: string;
  industry: string;
}

export function SimilarListings({ currentListingId, industry }: SimilarListingsProps) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [scrollPosition, setScrollPosition] = useState(0);

  useEffect(() => {
    const fetchSimilar = async () => {
      try {
        const data = await listingsApi.getAll({ industry, limit: '8' });
        const filtered = data.listings.filter((l: Listing) => l.id !== currentListingId).slice(0, 6);
        setListings(filtered);
      } catch (error) {
        console.error('Failed to fetch similar listings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSimilar();
  }, [currentListingId, industry]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const scroll = (direction: 'left' | 'right') => {
    const container = document.getElementById('similar-listings-container');
    if (container) {
      const scrollAmount = 320;
      const newPosition = direction === 'left'
        ? scrollPosition - scrollAmount
        : scrollPosition + scrollAmount;
      container.scrollTo({ left: newPosition, behavior: 'smooth' });
      setScrollPosition(newPosition);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-10" />
          </div>
        </div>
        <div className="flex gap-4 overflow-hidden">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="flex-shrink-0 w-72">
              <CardHeader className="pb-3">
                <Skeleton className="h-5 w-20 mb-2" />
                <Skeleton className="h-6 w-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-6 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (listings.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold">Benzer İlanlar</h3>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll('left')}
            disabled={scrollPosition <= 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll('right')}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div
        id="similar-listings-container"
        className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {listings.map((listing) => (
          <Link key={listing.id} href={`/listings/${listing.slug}`}>
            <Card className="flex-shrink-0 w-72 hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader className="pb-3">
                <Badge variant="secondary" className="w-fit mb-2">
                  {listing.industry}
                </Badge>
                <h4 className="font-semibold line-clamp-1">{listing.title}</h4>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {listing.shortDescription || 'Açıklama bulunmuyor'}
                </p>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  <p className="font-semibold">{formatPrice(listing.askingPrice)}</p>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{listing.location}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
