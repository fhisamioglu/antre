'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  DollarSign,
  Store,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';

interface Payment {
  id: string;
  type: 'LISTING_FEE' | 'SUCCESS_FEE' | 'SUBSCRIPTION';
  amount: number;
  currency: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  createdAt: string;
  listing?: {
    title: string;
    slug: string;
  } | null;
}

interface PaymentStats {
  totalSpent: number;
  completedPayments: number;
  pendingPayments: number;
}

const typeLabels: Record<string, string> = {
  LISTING_FEE: 'İlan Ücreti',
  SUCCESS_FEE: 'Başarı Komisyonu',
  SUBSCRIPTION: 'Abonelik',
};

const typeIcons: Record<string, React.ReactNode> = {
  LISTING_FEE: <Store className="w-4 h-4" />,
  SUCCESS_FEE: <TrendingUp className="w-4 h-4" />,
  SUBSCRIPTION: <CreditCard className="w-4 h-4" />,
};

const statusLabels: Record<string, string> = {
  PENDING: 'Bekliyor',
  COMPLETED: 'Tamamlandı',
  FAILED: 'Başarısız',
  REFUNDED: 'İade Edildi',
};

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  COMPLETED: 'bg-green-100 text-green-800 border-green-200',
  FAILED: 'bg-red-100 text-red-800 border-red-200',
  REFUNDED: 'bg-gray-100 text-gray-800 border-gray-200',
};

const statusIcons: Record<string, React.ReactNode> = {
  PENDING: <Clock className="w-3 h-3" />,
  COMPLETED: <CheckCircle2 className="w-3 h-3" />,
  FAILED: <XCircle className="w-3 h-3" />,
  REFUNDED: <RotateCcw className="w-3 h-3" />,
};

/**
 * Payment History Component
 * Displays user's payment history with status
 */
export function PaymentHistory() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/api/payments/my-payments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Ödemeler yüklenirken bir hata oluştu');
      }

      setPayments(data.payments || []);
    } catch (err: any) {
      setError(err.message || 'Ödemeler yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats
  const stats: PaymentStats = {
    totalSpent: payments
      .filter((p) => p.status === 'COMPLETED')
      .reduce((sum, p) => sum + p.amount, 0),
    completedPayments: payments.filter((p) => p.status === 'COMPLETED').length,
    pendingPayments: payments.filter((p) => p.status === 'PENDING').length,
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-8 w-24 mb-2" />
                <Skeleton className="h-4 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardContent className="pt-6">
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 text-red-600">
            <AlertCircle className="w-5 h-5" />
            <p>{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <DollarSign className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Toplam Harcama</p>
                <p className="text-xl font-semibold">
                  {formatAmount(stats.totalSpent, 'USD')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Tamamlanan Ödemeler</p>
                <p className="text-xl font-semibold">{stats.completedPayments}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Bekleyen Ödemeler</p>
                <p className="text-xl font-semibold">{stats.pendingPayments}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Ödeme Geçmişi
          </CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="text-center py-12">
              <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">
                Henüz ödeme yapmadınız
              </h3>
              <p className="text-slate-600">
                Yapacağınız ödemeler burada görünecektir.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tür</TableHead>
                  <TableHead>İlan</TableHead>
                  <TableHead>Tutar</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead>Tarih</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {typeIcons[payment.type]}
                        <span className="text-sm">{typeLabels[payment.type]}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {payment.listing ? (
                        <span className="text-sm text-slate-600">
                          {payment.listing.title}
                        </span>
                      ) : (
                        <span className="text-sm text-slate-400">-</span>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatAmount(payment.amount, payment.currency)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`flex items-center gap-1 w-fit ${statusColors[payment.status]}`}
                      >
                        {statusIcons[payment.status]}
                        {statusLabels[payment.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {formatDate(payment.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default PaymentHistory;
