'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Search, 
  Filter, 
  Eye, 
  CheckCircle, 
  XCircle, 
  Star, 
  StarOff,
  ChevronLeft,
  ChevronRight,
  Building2,
  MoreHorizontal
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Listing {
  id: string;
  title: string;
  slug: string;
  status: 'DRAFT' | 'PENDING_REVIEW' | 'ACTIVE' | 'REJECTED' | 'SOLD' | 'INACTIVE';
  askingPrice: number;
  isFeatured: boolean;
  createdAt: string;
  publishedAt: string | null;
  seller: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  _count: {
    offers: number;
    favorites: number;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const statusLabels: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  DRAFT: { label: 'Taslak', variant: 'secondary' },
  PENDING_REVIEW: { label: 'Onay Bekliyor', variant: 'outline' },
  ACTIVE: { label: 'Aktif', variant: 'default' },
  REJECTED: { label: 'Reddedildi', variant: 'destructive' },
  SOLD: { label: 'Satıldı', variant: 'default' },
  INACTIVE: { label: 'Pasif', variant: 'secondary' },
};

export default function AdminListingsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  
  // Dialog states
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      };
      if (statusFilter) params.status = statusFilter;
      
      const data = await adminApi.getAllListings(params);
      
      let filteredListings = data.listings || [];
      
      // Client-side search
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filteredListings = filteredListings.filter(
          (l: Listing) =>
            l.title.toLowerCase().includes(query) ||
            l.seller.email.toLowerCase().includes(query) ||
            `${l.seller.firstName} ${l.seller.lastName}`.toLowerCase().includes(query)
        );
      }
      
      setListings(filteredListings);
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 0 });
    } catch (error) {
      console.error('Failed to fetch listings:', error);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, statusFilter, searchQuery]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleReview = async () => {
    if (!selectedListing || !reviewAction) return;
    
    try {
      setProcessing(true);
      await adminApi.reviewListing(
        selectedListing.id,
        reviewAction,
        reviewAction === 'reject' ? rejectionReason : undefined
      );
      
      setReviewAction(null);
      setRejectionReason('');
      setSelectedListing(null);
      fetchListings();
    } catch (error) {
      console.error('Failed to review listing:', error);
    } finally {
      setProcessing(false);
    }
  };

  const handleFeatureToggle = async (listing: Listing) => {
    try {
      await adminApi.featureListing(listing.id, !listing.isFeatured);
      fetchListings();
    } catch (error) {
      console.error('Failed to toggle feature:', error);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('tr-TR');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">İlan Yönetimi</h1>
          <p className="text-muted-foreground">
            Platformdaki tüm ilanları görüntüleyin ve yönetin
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="İlan veya satıcı ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value || '')}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Durum filtresi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Tümü</SelectItem>
                <SelectItem value="PENDING_REVIEW">Onay Bekliyor</SelectItem>
                <SelectItem value="ACTIVE">Aktif</SelectItem>
                <SelectItem value="DRAFT">Taslak</SelectItem>
                <SelectItem value="REJECTED">Reddedildi</SelectItem>
                <SelectItem value="SOLD">Satıldı</SelectItem>
                <SelectItem value="INACTIVE">Pasif</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => { setSearchQuery(''); setStatusFilter(''); }}>
              Sıfırla
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Listings Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            İlanlar
          </CardTitle>
          <CardDescription>
            Toplam {pagination.total} ilan
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>İlan</TableHead>
                  <TableHead>Satıcı</TableHead>
                  <TableHead>Fiyat</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead className="text-center">Teklif</TableHead>
                  <TableHead className="text-center">Favori</TableHead>
                  <TableHead>Tarih</TableHead>
                  <TableHead className="text-right">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[50px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[50px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-[100px]" /></TableCell>
                    </TableRow>
                  ))
                ) : listings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      İlan bulunamadı
                    </TableCell>
                  </TableRow>
                ) : (
                  listings.map((listing) => (
                    <TableRow key={listing.id}>
                      <TableCell>
                        <div className="font-medium">{listing.title}</div>
                        {listing.isFeatured && (
                          <Badge variant="secondary" className="mt-1">
                            <Star className="h-3 w-3 mr-1 fill-current" />
                            Öne Çıkan
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{listing.seller.firstName} {listing.seller.lastName}</div>
                          <div className="text-muted-foreground text-xs">{listing.seller.email}</div>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {formatPrice(listing.askingPrice)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusLabels[listing.status]?.variant || 'secondary'}>
                          {statusLabels[listing.status]?.label || listing.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {listing._count.offers}
                      </TableCell>
                      <TableCell className="text-center">
                        {listing._count.favorites}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(listing.publishedAt || listing.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/listings/${listing.slug}`} target="_blank">
                            <Button variant="ghost" size="icon">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleFeatureToggle(listing)}
                            title={listing.isFeatured ? 'Öne Çıkarma Kaldır' : 'Öne Çıkar'}
                          >
                            {listing.isFeatured ? (
                              <StarOff className="h-4 w-4 text-yellow-500" />
                            ) : (
                              <Star className="h-4 w-4" />
                            )}
                          </Button>
                          {listing.status === 'PENDING_REVIEW' && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-green-600"
                                onClick={() => {
                                  setSelectedListing(listing);
                                  setReviewAction('approve');
                                }}
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-600"
                                onClick={() => {
                                  setSelectedListing(listing);
                                  setReviewAction('reject');
                                }}
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                {pagination.total} ilandan {(pagination.page - 1) * pagination.limit + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                  disabled={pagination.page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm">
                  Sayfa {pagination.page} / {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                  disabled={pagination.page === pagination.totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Review Dialog */}
      <Dialog open={!!selectedListing && !!reviewAction} onOpenChange={() => {
        setSelectedListing(null);
        setReviewAction(null);
        setRejectionReason('');
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewAction === 'approve' ? 'İlanı Onayla' : 'İlanı Reddet'}
            </DialogTitle>
            <DialogDescription>
              {selectedListing?.title}
            </DialogDescription>
          </DialogHeader>
          
          {reviewAction === 'reject' && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Reddetme Nedeni</label>
              <Textarea
                placeholder="Reddetme nedenini açıklayın..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>
          )}
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedListing(null);
                setReviewAction(null);
                setRejectionReason('');
              }}
            >
              İptal
            </Button>
            <Button
              onClick={handleReview}
              disabled={processing || (reviewAction === 'reject' && !rejectionReason)}
              variant={reviewAction === 'approve' ? 'default' : 'destructive'}
            >
              {processing ? 'İşleniyor...' : reviewAction === 'approve' ? 'Onayla' : 'Reddet'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
