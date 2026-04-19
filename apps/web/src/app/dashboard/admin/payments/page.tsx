'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Search, 
  Filter, 
  Download,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  TrendingUp,
  Wallet,
  CheckCircle,
  Clock,
  XCircle,
  DollarSign
} from 'lucide-react';

interface Payment {
  id: string;
  stripePaymentIntentId: string | null;
  amount: number;
  type: 'LISTING_FEE' | 'SUCCESS_FEE';
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  listing: {
    id: string;
    title: string;
    slug: string;
  } | null;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface PaymentStats {
  totalRevenue: number;
  listingFees: number;
  successFees: number;
  completedPayments: number;
  pendingPayments: number;
  failedPayments: number;
}

const statusLabels: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  PENDING: { label: 'Beklemede', variant: 'outline' },
  COMPLETED: { label: 'Tamamlandı', variant: 'default' },
  FAILED: { label: 'Başarısız', variant: 'destructive' },
  REFUNDED: { label: 'İade Edildi', variant: 'secondary' },
};

const typeLabels: Record<string, string> = {
  LISTING_FEE: 'İlan Ücreti',
  SUCCESS_FEE: 'Başarı Ücreti',
};

export default function AdminPaymentsPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      };
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;
      
      const data = await adminApi.getPayments(params);
      
      let filteredPayments = data.payments || [];
      
      // Client-side search
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filteredPayments = filteredPayments.filter(
          (p: Payment) =>
            p.user.email.toLowerCase().includes(query) ||
            p.user.firstName.toLowerCase().includes(query) ||
            p.user.lastName.toLowerCase().includes(query) ||
            (p.listing?.title && p.listing.title.toLowerCase().includes(query))
        );
      }
      
      setPayments(filteredPayments);
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 0 });
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, statusFilter, typeFilter, searchQuery]);

  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const data = await adminApi.getPaymentStats();
      setStats(data.stats || null);
    } catch (error) {
      console.error('Failed to fetch payment stats:', error);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
    fetchStats();
  }, [fetchPayments, fetchStats]);

  const handleExportCSV = () => {
    // Create CSV content
    const headers = ['ID', 'Tarih', 'Kullanıcı', 'Email', 'Tip', 'Durum', 'Tutar', 'İlan'];
    const rows = payments.map(p => [
      p.id,
      new Date(p.createdAt).toLocaleString('tr-TR'),
      `${p.user.firstName} ${p.user.lastName}`,
      p.user.email,
      typeLabels[p.type] || p.type,
      statusLabels[p.status]?.label || p.status,
      p.amount,
      p.listing?.title || '-',
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');
    
    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `odeme-raporu-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ödeme Yönetimi</h1>
          <p className="text-muted-foreground">
            Finansal raporlar ve ödeme geçmişi
          </p>
        </div>
        <Button onClick={handleExportCSV} variant="outline">
          <Download className="mr-2 h-4 w-4" />
          CSV İndir
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Gelir</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statsLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                formatPrice((stats?.totalRevenue || 0) / 100)
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Tüm zamanlar
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">İlan Ücretleri</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statsLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                formatPrice((stats?.listingFees || 0) / 100)
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Toplam ilan ücretleri
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Başarı Ücretleri</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statsLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                formatPrice((stats?.successFees || 0) / 100)
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Toplam başarı ücretleri
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">İşlem Durumu</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statsLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="flex items-center gap-2 text-sm">
                  <span className="flex items-center text-green-600">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    {stats?.completedPayments || 0}
                  </span>
                  <span className="text-muted-foreground">|</span>
                  <span className="flex items-center text-yellow-600">
                    <Clock className="h-3 w-3 mr-1" />
                    {stats?.pendingPayments || 0}
                  </span>
                  <span className="text-muted-foreground">|</span>
                  <span className="flex items-center text-red-600">
                    <XCircle className="h-3 w-3 mr-1" />
                    {stats?.failedPayments || 0}
                  </span>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Tamamlandı | Beklemede | Başarısız
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Kullanıcı veya ilan ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value || '')}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Durum" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Tümü</SelectItem>
                <SelectItem value="PENDING">Beklemede</SelectItem>
                <SelectItem value="COMPLETED">Tamamlandı</SelectItem>
                <SelectItem value="FAILED">Başarısız</SelectItem>
                <SelectItem value="REFUNDED">İade Edildi</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value || '')}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Tip" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Tümü</SelectItem>
                <SelectItem value="LISTING_FEE">İlan Ücreti</SelectItem>
                <SelectItem value="SUCCESS_FEE">Başarı Ücreti</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => { setSearchQuery(''); setStatusFilter(''); setTypeFilter(''); }}>
              Sıfırla
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Ödeme Geçmişi
          </CardTitle>
          <CardDescription>
            Toplam {pagination.total} ödeme kaydı
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Kullanıcı</TableHead>
                  <TableHead>Tip</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead>Tutar</TableHead>
                  <TableHead>İlan</TableHead>
                  <TableHead>Tarih</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                    </TableRow>
                  ))
                ) : payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Ödeme kaydı bulunamadı
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-mono text-xs">
                        {payment.id.slice(0, 8)}...
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{payment.user.firstName} {payment.user.lastName}</div>
                          <div className="text-muted-foreground text-xs">{payment.user.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {typeLabels[payment.type] || payment.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusLabels[payment.status]?.variant || 'secondary'}>
                          {statusLabels[payment.status]?.label || payment.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        {formatPrice(payment.amount / 100)}
                      </TableCell>
                      <TableCell>
                        {payment.listing ? (
                          <div className="text-sm max-w-[200px] truncate" title={payment.listing.title}>
                            {payment.listing.title}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {formatDate(payment.createdAt)}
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
                {pagination.total} kayıttan {(pagination.page - 1) * pagination.limit + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)}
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
    </div>
  );
}
