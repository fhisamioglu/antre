'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { userApi, listingsApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Heart, 
  MessageSquare, 
  Eye, 
  TrendingUp, 
  Search,
  ArrowRight,
  Building2,
  DollarSign
} from 'lucide-react';

interface DashboardStats {
  savedListings: number;
  sentOffers: number;
  pendingOffers: number;
  acceptedOffers: number;
}

interface SavedListing {
  id: string;
  title: string;
  slug: string;
  askingPrice: number;
  estimatedValue: number | null;
  industry: string;
  location: string;
  status: string;
}

interface SentOffer {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
  listing: {
    id: string;
    title: string;
    slug: string;
    askingPrice: number;
  };
}

export default function BuyerDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [savedListings, setSavedListings] = useState<SavedListing[]>([]);
  const [sentOffers, setSentOffers] = useState<SentOffer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [favoritesRes, offersRes] = await Promise.all([
          userApi.getFavorites(),
          userApi.getOffers(),
        ]);

        const favorites = favoritesRes.favorites || [];
        const offers = offersRes.offers || [];

        const pendingOffers = offers.filter((o: any) => o.status === 'PENDING').length;
        const acceptedOffers = offers.filter((o: any) => o.status === 'ACCEPTED').length;

        setStats({
          savedListings: favorites.length,
          sentOffers: offers.length,
          pendingOffers,
          acceptedOffers,
        });

        setSavedListings(favorites.slice(0, 5).map((f: any) => f.listing));
        setSentOffers(offers.slice(0, 5));
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getOfferStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      'PENDING': 'secondary',
      'ACCEPTED': 'default',
      'REJECTED': 'destructive',
      'WITHDRAWN': 'outline',
      'EXPIRED': 'secondary',
    };
    const labels: Record<string, string> = {
      'PENDING': 'Bekliyor',
      'ACCEPTED': 'Kabul Edildi',
      'REJECTED': 'Reddedildi',
      'WITHDRAWN': 'Geri Çekildi',
      'EXPIRED': 'Süresi Doldu',
    };
    return <Badge variant={variants[status] || 'default'}>{labels[status] || status}</Badge>;
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Hoş Geldiniz, {user?.firstName}
          </h1>
          <p className="text-muted-foreground">
            Alıcı panelinizden favori ilanlarınızı ve tekliflerinizi yönetebilirsiniz.
          </p>
        </div>
        <Link href="/listings">
          <Button>
            <Search className="mr-2 h-4 w-4" />
            İlan Ara
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Favori İlanlar</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.savedListings || 0}</div>
            <p className="text-xs text-muted-foreground">
              Kaydedilmiş ilan
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gönderilen Teklifler</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.sentOffers || 0}</div>
            <p className="text-xs text-muted-foreground">
              Toplam teklif
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bekleyen Teklifler</CardTitle>
            <div className="h-4 w-4 rounded-full bg-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.pendingOffers || 0}</div>
            <p className="text-xs text-muted-foreground">
              Yanıt bekleniyor
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kabul Edilen</CardTitle>
            <div className="h-4 w-4 rounded-full bg-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.acceptedOffers || 0}</div>
            <p className="text-xs text-muted-foreground">
              Başarılı teklif
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Listings & Offers */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Saved Listings */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Favori İlanlarım</CardTitle>
              <CardDescription>Kaydettiğiniz ilanlar</CardDescription>
            </div>
            <Link href="/dashboard/buyer/favorites">
              <Button variant="ghost" size="sm">
                Tümü
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {savedListings.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Heart className="mx-auto h-10 w-10 mb-2 opacity-50" />
                Henüz favori ilanınız bulunmuyor.
                <div className="mt-2">
                  <Link href="/listings">
                    <Button variant="outline" size="sm">İlanları Keşfet</Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {savedListings.map((listing) => (
                  <Link
                    key={listing.id}
                    href={`/listings/${listing.slug}`}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{listing.title}</p>
                      <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                        <Building2 className="h-3 w-3" />
                        <span>{listing.industry}</span>
                        <span>•</span>
                        <span>{listing.location}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">${listing.askingPrice?.toLocaleString()}</p>
                      {listing.estimatedValue && (
                        <p className="text-xs text-green-600">
                          Tah: ${listing.estimatedValue.toLocaleString()}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sent Offers */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Tekliflerim</CardTitle>
              <CardDescription>Gönderdiğiniz son teklifler</CardDescription>
            </div>
            <Link href="/dashboard/buyer/offers">
              <Button variant="ghost" size="sm">
                Tümü
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {sentOffers.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <MessageSquare className="mx-auto h-10 w-10 mb-2 opacity-50" />
                Henüz teklif göndermediniz.
                <div className="mt-2">
                  <Link href="/listings">
                    <Button variant="outline" size="sm">İlanlara Göz At</Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {sentOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="flex items-center justify-between p-3 rounded-lg border"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{offer.listing.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {getOfferStatusBadge(offer.status)}
                        <span className="text-sm text-muted-foreground">
                          {new Date(offer.createdAt).toLocaleDateString('tr-TR')}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-primary">
                        ${offer.amount?.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        İlan: ${offer.listing.askingPrice?.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
