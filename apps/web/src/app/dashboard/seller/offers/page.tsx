'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  MessageSquare, 
  Search,
  Check,
  X,
  User,
  DollarSign,
  Calendar,
  ArrowRight
} from 'lucide-react';

interface Offer {
  id: string;
  amount: number;
  currency: string;
  status: string;
  terms: string | null;
  createdAt: string;
  expiresAt: string;
  listing: {
    id: string;
    title: string;
    slug: string;
    askingPrice: number;
  };
  buyer: {
    id: string;
    firstName: string;
    lastName: string;
    kycStatus: string;
  };
}

const statusOptions = [
  { value: 'all', label: 'Tümü' },
  { value: 'PENDING', label: 'Bekliyor' },
  { value: 'ACCEPTED', label: 'Kabul Edildi' },
  { value: 'REJECTED', label: 'Reddedildi' },
  { value: 'EXPIRED', label: 'Süresi Doldu' },
];

export default function SellerOffersPage() {
  const { user } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [filteredOffers, setFilteredOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [actionDialog, setActionDialog] = useState<'accept' | 'reject' | null>(null);

  useEffect(() => {
    const fetchOffers = async () => {
      try {
        const response = await fetch('/api/offers/received', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        });
        const data = await response.json();
        setOffers(data.offers || []);
        setFilteredOffers(data.offers || []);
      } catch (error) {
        console.error('Failed to fetch offers:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOffers();
  }, []);

  useEffect(() => {
    let filtered = offers;

    if (searchQuery) {
      filtered = filtered.filter(
        (offer) =>
          offer.listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          offer.buyer.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          offer.buyer.lastName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((offer) => offer.status === statusFilter);
    }

    setFilteredOffers(filtered);
  }, [searchQuery, statusFilter, offers]);

  const getStatusBadge = (status: string) => {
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

  const handleAction = async (action: 'accept' | 'reject') => {
    if (!selectedOffer) return;

    try {
      const response = await fetch(`/api/offers/${selectedOffer.id}/respond`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ status: action === 'accept' ? 'ACCEPTED' : 'REJECTED' }),
      });

      if (!response.ok) {
        throw new Error('Failed to update offer');
      }

      // Update local state
      setOffers(offers.map(o => 
        o.id === selectedOffer.id 
          ? { ...o, status: action === 'accept' ? 'ACCEPTED' : 'REJECTED' }
          : o
      ));

      setActionDialog(null);
      setSelectedOffer(null);
    } catch (error) {
      console.error('Failed to update offer:', error);
      alert('Teklif güncellenirken bir hata oluştu.');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const getDaysRemaining = (expiresAt: string) => {
    const days = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days > 0 ? `${days} gün kaldı` : 'Süresi doldu';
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Gelen Teklifler</h1>
        <p className="text-muted-foreground">
          İlanlarınıza gelen teklifleri görüntüleyin ve yönetin.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Teklif</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{offers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bekleyen</CardTitle>
            <div className="h-4 w-4 rounded-full bg-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {offers.filter(o => o.status === 'PENDING').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kabul Edilen</CardTitle>
            <div className="h-4 w-4 rounded-full bg-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {offers.filter(o => o.status === 'ACCEPTED').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reddedilen</CardTitle>
            <div className="h-4 w-4 rounded-full bg-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {offers.filter(o => o.status === 'REJECTED').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Teklif veya alıcı ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={(value) => value && setStatusFilter(value)}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Durum" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Offers List */}
      <Card>
        <CardHeader>
          <CardTitle>Teklif Listesi</CardTitle>
          <CardDescription>
            Toplam {filteredOffers.length} teklif bulundu
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredOffers.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-semibold">Teklif bulunamadı</h3>
              <p className="text-muted-foreground">
                {searchQuery || statusFilter !== 'all'
                  ? 'Arama kriterlerinize uygun teklif bulunamadı.'
                  : 'Henüz bir teklif almadınız.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="flex flex-col p-4 rounded-lg border gap-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold">{offer.listing.title}</h3>
                        {getStatusBadge(offer.status)}
                        {offer.buyer.kycStatus === 'APPROVED' && (
                          <Badge variant="outline" className="text-green-600">KYC Onaylı</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {offer.buyer.firstName} {offer.buyer.lastName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(offer.createdAt)}
                        </span>
                        {offer.status === 'PENDING' && (
                          <span className="text-yellow-600">
                            {getDaysRemaining(offer.expiresAt)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-primary">
                        ${offer.amount.toLocaleString()}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        İlan: ${offer.listing.askingPrice.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {offer.terms && (
                    <div className="text-sm text-muted-foreground bg-muted p-3 rounded">
                      <span className="font-medium">Şartlar:</span> {offer.terms}
                    </div>
                  )}

                  {offer.status === 'PENDING' && (
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => {
                          setSelectedOffer(offer);
                          setActionDialog('reject');
                        }}
                      >
                        <X className="mr-1 h-4 w-4" />
                        Reddet
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedOffer(offer);
                          setActionDialog('accept');
                        }}
                      >
                        <Check className="mr-1 h-4 w-4" />
                        Kabul Et
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Dialog */}
      <Dialog open={!!actionDialog} onOpenChange={() => setActionDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog === 'accept' ? 'Teklifi Kabul Et' : 'Teklifi Reddet'}
            </DialogTitle>
            <DialogDescription>
              {actionDialog === 'accept' 
                ? 'Bu teklifi kabul etmek istediğinize emin misiniz? Bu işlem geri alınamaz.'
                : 'Bu teklifi reddetmek istediğinize emin misiniz?'
              }
            </DialogDescription>
          </DialogHeader>
          {selectedOffer && (
            <div className="py-4">
              <div className="rounded-lg border p-4 space-y-2">
                <p><span className="font-medium">İlan:</span> {selectedOffer.listing.title}</p>
                <p><span className="font-medium">Alıcı:</span> {selectedOffer.buyer.firstName} {selectedOffer.buyer.lastName}</p>
                <p><span className="font-medium">Teklif:</span> ${selectedOffer.amount.toLocaleString()}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>
              İptal
            </Button>
            <Button
              variant={actionDialog === 'accept' ? 'default' : 'destructive'}
              onClick={() => handleAction(actionDialog!)}
            >
              {actionDialog === 'accept' ? 'Kabul Et' : 'Reddet'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
