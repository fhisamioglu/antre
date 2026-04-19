'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { userApi, listingsApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  MessageSquare, 
  Eye, 
  TrendingUp, 
  Plus,
  ArrowRight,
  DollarSign,
  Clock
} from 'lucide-react';

interface DashboardStats {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  totalOffers: number;
  pendingOffers: number;
  totalViews: number;
}

interface RecentListing {
  id: string;
  title: string;
  status: string;
  askingPrice: number;
  _count: {
    offers: number;
    favorites: number;
  };
}

interface RecentOffer {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
  listing: {
    id: string;
    title: string;
    slug: string;
  };
  buyer: {
    firstName: string;
    lastName: string;
  };
}

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentListings, setRecentListings] = useState<RecentListing[]>([]);
  const [recentOffers, setRecentOffers] = useState<RecentOffer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [listingsRes, offersRes] = await Promise.all([
          userApi.getListings(),
          fetch('/api/offers/received', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
            },
          }).then(res => res.json()),
        ]);

        const listings = listingsRes.listings || [];
        const offers = offersRes.offers || [];

        // Calculate stats
        const activeListings = listings.filter((l: any) => l.status === 'ACTIVE').length;
        const pendingListings = listings.filter((l: any) => l.status === 'PENDING_REVIEW').length;
        const pendingOffers = offers.filter((o: any) => o.status === 'PENDING').length;
        const totalViews = listings.reduce((sum: number, l: any) => sum + (l.viewCount || 0), 0);

        setStats({
          totalListings: listings.length,
          activeListings,
          pendingListings,
          totalOffers: offers.length,
          pendingOffers,
          totalViews,
        });

        setRecentListings(listings.slice(0, 5));
        setRecentOffers(offers.slice(0, 5));
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      'ACTIVE': 'default',
      'PENDING_REVIEW': 'secondary',
      'DRAFT': 'outline',
      'SOLD': 'default',
      'REJECTED': 'destructive',
      'DELISTED': 'secondary',
      'UNDER_OFFER': 'default',
    };
    const labels: Record<string, string> = {
      'ACTIVE': 'Aktif',
      'PENDING_REVIEW': 'İnceleniyor',
      'DRAFT': 'Taslak',
      'SOLD': 'Satıldı',
      'REJECTED': 'Reddedildi',
      'DELISTED': 'Kaldırıldı',
      'UNDER_OFFER': 'Teklif Altında',
    };
    return <Badge variant={variants[status] || 'default'}>{labels[status] || status}</Badge>;
  };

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
            Satıcı panelinizden ilanlarınızı ve tekliflerinizi yönetebilirsiniz.
          </p>
        </div>
        <Link href="/listings/create">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Yeni İlan
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam İlan</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalListings || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats?.activeListings || 0} aktif ilan
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gelen Teklifler</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalOffers || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats?.pendingOffers || 0} bekleyen teklif
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Görüntülenme</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalViews || 0}</div>
            <p className="text-xs text-muted-foreground">
              Tüm ilanlarınız
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">İnceleniyor</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.pendingListings || 0}</div>
            <p className="text-xs text-muted-foreground">
              Onay bekleyen ilan
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Listings & Offers */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Listings */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Son İlanlarınız</CardTitle>
              <CardDescription>En son eklediğiniz ilanlar</CardDescription>
            </div>
            <Link href="/dashboard/seller/listings">
              <Button variant="ghost" size="sm">
                Tümü
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentListings.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                Henüz ilanınız bulunmuyor.
                <div className="mt-2">
                  <Link href="/listings/create">
                    <Button variant="outline" size="sm">İlan Oluştur</Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {recentListings.map((listing) => (
                  <div
                    key={listing.id}
                    className="flex items-center justify-between p-3 rounded-lg border"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{listing.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {getStatusBadge(listing.status)}
                        <span className="text-sm text-muted-foreground">
                          ${listing.askingPrice?.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" />
                        {listing._count.offers}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {listing._count.favorites}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Offers */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Son Teklifler</CardTitle>
              <CardDescription>İlanlarınıza gelen son teklifler</CardDescription>
            </div>
            <Link href="/dashboard/seller/offers">
              <Button variant="ghost" size="sm">
                Tümü
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentOffers.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                Henüz teklif bulunmuyor.
              </div>
            ) : (
              <div className="space-y-4">
                {recentOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="flex items-center justify-between p-3 rounded-lg border"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{offer.listing.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {getOfferStatusBadge(offer.status)}
                        <span className="text-sm font-medium">
                          ${offer.amount?.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {offer.buyer.firstName} {offer.buyer.lastName}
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
