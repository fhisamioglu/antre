'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PaymentModal } from '@/components/payment/PaymentModal';
import { listingsApi, userApi } from '@/lib/api';
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Send,
  Building2,
  AlertCircle,
  CreditCard,
} from 'lucide-react';

interface Listing {
  id: string;
  title: string;
  slug: string;
  askingPrice: number;
  status: string;
  industry: string;
  location: string;
  viewCount: number;
  createdAt: string;
  _count: {
    favorites: number;
    offers: number;
  };
}

const statusLabels: Record<string, string> = {
  DRAFT: 'Taslak',
  PENDING_REVIEW: 'İncelemede',
  ACTIVE: 'Aktif',
  UNDER_OFFER: 'Teklif Alındı',
  SOLD: 'Satıldı',
  DELISTED: 'Kaldırıldı',
  REJECTED: 'Reddedildi',
};

const statusColors: Record<string, string> = {
  DRAFT: 'bg-gray-500',
  PENDING_REVIEW: 'bg-yellow-500',
  ACTIVE: 'bg-green-500',
  UNDER_OFFER: 'bg-blue-500',
  SOLD: 'bg-purple-500',
  DELISTED: 'bg-red-500',
  REJECTED: 'bg-red-600',
};

export default function SellerListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentModal, setPaymentModal] = useState<{
    isOpen: boolean;
    listingId: string;
    listingTitle: string;
  }>({
    isOpen: false,
    listingId: '',
    listingTitle: '',
  });

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    try {
      const data = await userApi.getListings();
      setListings(data.listings);
    } catch (err) {
      setError('İlanlar yüklenirken bir hata oluştu');
      console.error('Failed to fetch listings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bu ilanı silmek istediğinize emin misiniz?')) return;

    try {
      await listingsApi.delete(id);
      setListings((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      console.error('Failed to delete listing:', err);
      alert('İlan silinirken bir hata oluştu');
    }
  };

  const handleSubmit = async (id: string) => {
    try {
      await listingsApi.submit(id);
      fetchListings();
    } catch (err) {
      console.error('Failed to submit listing:', err);
      alert('İlan gönderilirken bir hata oluştu');
    }
  };

  const handlePayListing = (id: string, title: string) => {
    setPaymentModal({
      isOpen: true,
      listingId: id,
      listingTitle: title,
    });
  };

  const handlePaymentSuccess = () => {
    fetchListings();
    setPaymentModal({ isOpen: false, listingId: '', listingTitle: '' });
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
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-4 w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">İlanlarım</h1>
          <p className="text-muted-foreground">
            {listings.length} ilan bulunuyor
          </p>
        </div>
        <Link href="/dashboard/seller/listings/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Yeni İlan
          </Button>
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {listings.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Henüz İlanınız Yok</h3>
            <p className="text-muted-foreground mb-6">
              Şirketinizi satmak için ilk ilanınızı oluşturun
            </p>
            <Link href="/dashboard/seller/listings/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                İlan Oluştur
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {listings.map((listing) => (
            <Card key={listing.id}>
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-lg">{listing.title}</h3>
                      <Badge className={statusColors[listing.status]}>
                        {statusLabels[listing.status]}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <span>{listing.industry}</span>
                      <span>•</span>
                      <span>{listing.location}</span>
                      <span>•</span>
                      <span className="font-semibold text-foreground">
                        {formatPrice(listing.askingPrice)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-2">
                      <span>{listing.viewCount} görüntülenme</span>
                      <span>•</span>
                      <span>{listing._count.favorites} favori</span>
                      <span>•</span>
                      <span>{listing._count.offers} teklif</span>
                      <span>•</span>
                      <span>{formatDate(listing.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {listing.status === 'DRAFT' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSubmit(listing.id)}
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Gönder
                      </Button>
                    )}
                    {listing.status === 'PENDING_REVIEW' && (
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handlePayListing(listing.id, listing.title)}
                      >
                        <CreditCard className="h-4 w-4 mr-2" />
                        Öde ($50)
                      </Button>
                    )}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/listings/${listing.slug}`}>
                            <Eye className="h-4 w-4 mr-2" />
                            Görüntüle
                          </Link>
                        </DropdownMenuItem>
                        {listing.status === 'DRAFT' && (
                          <DropdownMenuItem asChild>
                            <Link href={`/dashboard/seller/listings/${listing.id}/edit`}>
                              <Edit className="h-4 w-4 mr-2" />
                              Düzenle
                            </Link>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          className="text-red-600"
                          onClick={() => handleDelete(listing.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Sil
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <PaymentModal
        listingId={paymentModal.listingId}
        listingTitle={paymentModal.listingTitle}
        isOpen={paymentModal.isOpen}
        onClose={() => setPaymentModal({ isOpen: false, listingId: '', listingTitle: '' })}
        onSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
