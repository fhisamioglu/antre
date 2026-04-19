'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, Building2, MapPin, TrendingUp, Eye } from 'lucide-react';
import { userApi } from '@/lib/api';
import { cn } from '@/lib/utils';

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
  employeeCount: string | null;
  _count: {
    favorites: number;
  };
  isFavorited?: boolean;
}

interface ListingCardProps {
  listing: Listing;
  showFavorite?: boolean;
  className?: string;
}

export function ListingCard({ listing, showFavorite = true, className }: ListingCardProps) {
  const [isFavorited, setIsFavorited] = useState(listing.isFavorited || false);
  const [favoriteCount, setFavoriteCount] = useState(listing._count.favorites);
  const [isAnimating, setIsAnimating] = useState(false);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      setIsAnimating(true);
      if (isFavorited) {
        await userApi.removeFavorite(listing.id);
        setFavoriteCount((prev) => prev - 1);
      } else {
        await userApi.addFavorite(listing.id);
        setFavoriteCount((prev) => prev + 1);
      }
      setIsFavorited(!isFavorited);
      setTimeout(() => setIsAnimating(false), 300);
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      setIsAnimating(false);
    }
  };

  return (
    <Link href={`/listings/${listing.slug}`}>
      <Card className={cn("h-full hover:shadow-lg transition-all duration-300 cursor-pointer group", className)}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between mb-2">
            <Badge variant="secondary" className="text-xs">
              {listing.industry}
            </Badge>
            {showFavorite && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 -mr-2 -mt-2"
                onClick={handleFavorite}
              >
                <Heart
                  className={cn(
                    "h-5 w-5 transition-all duration-300",
                    isFavorited ? "fill-red-500 text-red-500 scale-110" : "text-muted-foreground",
                    isAnimating && "scale-125"
                  )}
                />
              </Button>
            )}
          </div>
          <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-primary transition-colors">
            {listing.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">
            {listing.shortDescription || 'Açıklama bulunmuyor'}
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Fiyat</span>
              <span className="font-semibold text-lg">{formatPrice(listing.askingPrice)}</span>
            </div>

            {listing.estimatedValue && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Tahmini Değer
                </span>
                <span className="text-green-600 font-medium">
                  {formatPrice(listing.estimatedValue)}
                </span>
              </div>
            )}

            <div className="pt-3 border-t border-border/50 space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                <span>{listing.location}</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                {listing.yearFounded && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="h-3.5 w-3.5" />
                    <span>{listing.yearFounded} Kuruluş</span>
                  </div>
                )}
                {listing.employeeCount && (
                  <span className="text-muted-foreground">{listing.employeeCount} çalışan</span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Heart className="h-3.5 w-3.5" />
                <span>{favoriteCount}</span>
              </div>
              <Button variant="ghost" size="sm" className="h-8 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                <Eye className="h-3.5 w-3.5 mr-1" />
                İncele
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
