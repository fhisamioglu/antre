'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ListingGallery } from '@/components/listings/ListingGallery';
import { ListingMetrics } from '@/components/listings/ListingMetrics';
import { SimilarListings } from '@/components/listings/SimilarListings';
import { MakeOfferModal } from '@/components/offers/MakeOfferModal';
import { listingsApi, userApi } from '@/lib/api';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Users,
  Heart,
  Building2,
  TrendingUp,
  DollarSign,
  AlertCircle,
  Share2,
  Flag,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface Seller {
  id: string;
  firstName: string;
  lastName: string;
  kycStatus: string;
}

interface Valuation {
  id: string;
  estimatedValue: number;
  multiplier: number;
  createdAt: string;
}

interface Listing {
  id: string;
  title: string;
  description: string;
  shortDescription: string | null;
  slug: string;
  askingPrice: number;
  estimatedValue: number | null;
  industry: string;
  subIndustry: string | null;
  location: string;
  yearFounded: number | null;
  employeeCount: string | null;
  financials: {
    mrr?: number;
    arr?: number;
    growthRate?: number;
    profitMargin?: number;
    churnRate?: number;
    ltv?: number;
    cac?: number;
  } | null;
  metrics: {
    activeUsers?: number;
    totalCustomers?: number;
    traffic?: { monthly?: number };
  } | null;
  techStack: string[];
  reasonForSelling: string | null;
  includedAssets: string | null;
  assets: string[] | null;
  viewCount: number;
  createdAt: string;
  seller: Seller;
  valuations: Valuation[];
  _count?: {
    favorites: number;
  };
  isFavorited?: boolean;
}

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const slug = params.slug as string;

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFavorited, setIsFavorited] = useState(false);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);

  useEffect(() => {
    const fetchListing = async () => {
      try {
        const data = await listingsApi.getBySlug(slug);
        setListing(data.listing);
        setFavoriteCount(data.listing._count?.favorites || 0);
        setIsFavorited(data.listing.isFavorited || false);
      } catch (err) {
        setError('İlan yüklenirken bir hata oluştu.');
        console.error('Failed to fetch listing:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchListing();
  }, [slug]);

  const handleFavorite = async () => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    try {
      setIsAnimating(true);
      if (isFavorited) {
        await userApi.removeFavorite(listing!.id);
        setFavoriteCount((prev) => prev - 1);
      } else {
        await userApi.addFavorite(listing!.id);
        setFavoriteCount((prev) => prev + 1);
      }
      setIsFavorited(!isFavorited);
      setTimeout(() => setIsAnimating(false), 300);
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      setIsAnimating(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: listing?.title || 'Antre - Şirket İlanı',
        url: window.location.href,
      });
    } catch {
      // Fallback to clipboard
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-8">
          <Skeleton className="h-10 w-32 mb-6" />
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="aspect-video w-full" />
              <div className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
            <div className="space-y-6">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-60 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-16">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
            <h1 className="text-2xl font-bold mb-2">İlan Bulunamadı</h1>
            <p className="text-muted-foreground mb-6">
              Aradığınız ilan bulunamadı veya kaldırılmış olabilir.
            </p>
            <Link href="/listings">
              <Button>
                <ArrowLeft className="h-4 w-4 mr-2" />
                İlanlara Dön
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const latestValuation = listing.valuations?.[0];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <div className="border-b bg-muted/30">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <Link href="/listings">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Tüm İlanlar
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handleShare}>
                <Share2 className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon">
                <Flag className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Header */}
            <div>
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">{listing.industry}</Badge>
                  {listing.subIndustry && (
                    <Badge variant="outline">{listing.subIndustry}</Badge>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <TrendingUp className="h-4 w-4" />
                    {listing.viewCount} görüntülenme
                  </span>
                </div>
              </div>
              <h1 className="text-3xl font-bold mb-4">{listing.title}</h1>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {listing.location}
                </span>
                {listing.yearFounded && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {listing.yearFounded} Kuruluş
                  </span>
                )}
                {listing.employeeCount && (
                  <span className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    {listing.employeeCount} çalışan
                  </span>
                )}
              </div>
            </div>

            {/* Gallery */}
            <ListingGallery
              images={listing.assets || []}
              title={listing.title}
            />

            {/* Description */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Şirket Açıklaması</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground whitespace-pre-line">
                  {listing.description}
                </p>
              </CardContent>
            </Card>

            {/* Financial Metrics */}
            <ListingMetrics
              financials={listing.financials || undefined}
              metrics={listing.metrics || undefined}
              techStack={listing.techStack}
              employeeCount={listing.employeeCount || undefined}
              yearFounded={listing.yearFounded || undefined}
            />

            {/* Reason for Selling */}
            {listing.reasonForSelling && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Satış Nedeni</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground whitespace-pre-line">
                    {listing.reasonForSelling}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Included Assets */}
            {listing.includedAssets && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Dahil Olan Varlıklar</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground whitespace-pre-line">
                    {listing.includedAssets}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Similar Listings */}
            <Separator />
            <SimilarListings
              currentListingId={listing.id}
              industry={listing.industry}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Price Card */}
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  Fiyat Bilgisi
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">İstenen Fiyat</p>
                  <p className="text-3xl font-bold">{formatPrice(listing.askingPrice)}</p>
                </div>

                {listing.estimatedValue && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Tahmini Değer</p>
                    <div className="flex items-center gap-2">
                      <p className="text-xl font-semibold text-green-600">
                        {formatPrice(listing.estimatedValue)}
                      </p>
                      {latestValuation && (
                        <Badge variant="outline" className="text-xs">
                          {latestValuation.multiplier}x
                        </Badge>
                      )}
                    </div>
                    <Link href="/valuation">
                      <Button variant="link" className="h-auto p-0 text-xs">
                        Değerleme aracını kullan
                      </Button>
                    </Link>
                  </div>
                )}

                <Separator />

                {/* Seller Info */}
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Satıcı</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <Building2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">
                        {listing.seller.firstName} {listing.seller.lastName}
                      </p>
                      {listing.seller.kycStatus === 'APPROVED' && (
                        <Badge variant="secondary" className="text-xs">
                          Doğrulanmış
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Actions */}
                <div className="space-y-3">
                  {isAuthenticated && user?.role === 'BUYER' ? (
                    <Button className="w-full" size="lg" onClick={() => setIsOfferModalOpen(true)}>
                      Teklif Yap
                    </Button>
                  ) : !isAuthenticated ? (
                    <Link href="/auth/login">
                      <Button className="w-full" size="lg">
                        Giriş Yap - Teklif Yap
                      </Button>
                    </Link>
                  ) : null}

                  <Button
                    variant="outline"
                    className="w-full"
                    size="lg"
                    onClick={handleFavorite}
                  >
                    <Heart
                      className={`h-5 w-5 mr-2 transition-all ${
                        isFavorited ? 'fill-red-500 text-red-500' : ''
                      } ${isAnimating ? 'scale-125' : ''}`}
                    />
                    {isFavorited ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
                    {favoriteCount > 0 && ` (${favoriteCount})`}
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground text-center">
                  İlan Tarihi: {formatDate(listing.createdAt)}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Make Offer Modal */}
      {listing && (
        <MakeOfferModal
          listingId={listing.id}
          listingTitle={listing.title}
          askingPrice={listing.askingPrice}
          isOpen={isOfferModalOpen}
          onClose={() => setIsOfferModalOpen(false)}
          onSuccess={() => {
            // Optionally refresh or show success message
            alert('Teklifiniz başarıyla gönderildi!');
          }}
        />
      )}
    </div>
  );
}
