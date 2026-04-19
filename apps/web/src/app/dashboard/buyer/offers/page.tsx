'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { userApi } from '@/lib/api';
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
  MessageSquare, 
  Search,
  Building2,
  DollarSign,
  Calendar,
  ArrowRight,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle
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
    industry: string;
    location: string;
    status: string;
  };
}

const statusOptions = [
  { value: 'all', label: 'Tümü' },
  { value: 'PENDING', label: 'Bekliyor' },
  { value: 'ACCEPTED', label: 'Kabul Edildi' },
  { value: 'REJECTED', label: 'Reddedildi' },
  { value: 'EXPIRED', label: 'Süresi Doldu' },
];

export default function BuyerOffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [filteredOffers, setFilteredOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const fetchOffers = async () => {
      try {
        const data = await userApi.getOffers();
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
          offer.listing.industry.toLowerCase().includes(searchQuery.toLowerCase())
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'REJECTED':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'PENDING':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'EXPIRED':
        return <AlertCircle className="h-5 w-5 text-gray-500" />;
      default:
        return <MessageSquare className="h-5 w-5 text-muted-foreground" />;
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
    if (days < 0) return 'Süresi doldu';
    if (days === 0) return 'Bugün son gün';
    return `${days} gün kaldı`;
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
        <h1 className="text-2xl font-bold tracking-tight">Tekliflerim</h1>
        <p className="text-muted-foreground">
          Gönderdiğiniz teklifleri görüntüleyin ve takip edin.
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
            <Clock className="h-4 w-4 text-yellow-500" />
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
            <CheckCircle className="h-4 w-4 text-green-500" />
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
            <XCircle className="h-4 w-4 text-red-500" />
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
                placeholder="İlan ara..."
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
                  : 'Henüz bir teklif göndermediniz.'}
              </p>
              {!searchQuery && statusFilter === 'all' && (
                <div className="mt-4">
                  <Link href="/listings">
                    <Button>
                      <Search className="mr-2 h-4 w-4" />
                      İlanlara Göz At
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg border gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="mt-1">
                      {getStatusIcon(offer.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{offer.listing.title}</h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {offer.listing.industry}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(offer.createdAt)}
                        </span>
                      </div>
                      {offer.terms && (
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                          <span className="font-medium">Şartlar:</span> {offer.terms}
                        </p>
                      )}
                      {offer.status === 'PENDING' && (
                        <p className="text-sm text-yellow-600 mt-1">
                          <Clock className="inline h-3 w-3 mr-1" />
                          {getDaysRemaining(offer.expiresAt)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start sm:items-end gap-2">
                    {getStatusBadge(offer.status)}
                    <div className="flex items-baseline gap-1">
                      <span className="text-sm text-muted-foreground">Teklifiniz:</span>
                      <span className="text-xl font-bold text-primary">
                        ${offer.amount.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      İlan: ${offer.listing.askingPrice.toLocaleString()}
                    </div>
                    <Link href={`/listings/${offer.listing.slug}`}>
                      <Button variant="ghost" size="sm" className="mt-1">
                        İlanı Gör
                        <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
