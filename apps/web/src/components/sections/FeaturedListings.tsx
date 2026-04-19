'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { listingsApi } from '@/lib/api';
import { Building2, MapPin, TrendingUp } from 'lucide-react';

interface Listing {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  askingPrice: number;
  estimatedValue: number | null;
  industry: string;
  location: string;
  yearFounded: number | null;
  _count: {
    favorites: number;
  };
}

export function FeaturedListings() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchListings = async () => {
      try {
        const data = await listingsApi.getAll({ limit: '4' });
        setListings(data.listings);
      } catch (error) {
        console.error('Failed to fetch listings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchListings();
  }, []);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(price);
  };

  if (loading) {
    return (
      <section className="py-20">
        <div className="container">
          <div className="text-center">
            <div className="animate-pulse">Yükleniyor...</div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20">
      <div className="container">
        <div className="flex justify-between items-end mb-12">
          <div>
            <h2 className="text-3xl font-bold mb-2">Öne Çıkan Şirketler</h2>
            <p className="text-muted-foreground">
              Satışa hazır, doğrulanmış şirketler
            </p>
          </div>
          <Link href="/listings">
            <Button variant="outline">Tümünü Gör</Button>
          </Link>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {listings.map((listing) => (
            <Link key={listing.id} href={`/listings/${listing.slug}`}>
              <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="secondary">{listing.industry}</Badge>
                  </div>
                  <h3 className="font-semibold line-clamp-1">{listing.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {listing.shortDescription || 'Açıklama bulunmuyor'}
                  </p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Fiyat</span>
                      <span className="font-semibold">{formatPrice(listing.askingPrice)}</span>
                    </div>
                    
                    {listing.estimatedValue && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Değerleme</span>
                        <span className="font-semibold text-green-600">
                          {formatPrice(Number(listing.estimatedValue))}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-sm text-muted-foreground pt-3 border-t">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-4 w-4" />
                        {listing.location}
                      </div>
                      {listing.yearFounded && (
                        <div className="flex items-center gap-1">
                          <Building2 className="h-4 w-4" />
                          {listing.yearFounded}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}