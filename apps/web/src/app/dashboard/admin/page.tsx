'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Package, 
  Shield,
  TrendingUp,
  ArrowRight,
  DollarSign,
  Activity
} from 'lucide-react';

interface AdminStats {
  totalUsers: number;
  totalListings: number;
  pendingListings: number;
  pendingKyc: number;
  totalRevenue: number;
  activeDeals: number;
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await adminApi.getStats();
        setStats(data.stats || {
          totalUsers: 0,
          totalListings: 0,
          pendingListings: 0,
          pendingKyc: 0,
          totalRevenue: 0,
          activeDeals: 0,
        });
      } catch (error) {
        console.error('Failed to fetch admin stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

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
        <h1 className="text-2xl font-bold tracking-tight">
          Hoş Geldiniz, {user?.firstName}
        </h1>
        <p className="text-muted-foreground">
          Yönetici panelinden platform istatistiklerini ve işlemlerini yönetebilirsiniz.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Kullanıcı</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalUsers || 0}</div>
            <p className="text-xs text-muted-foreground">
              Kayıtlı kullanıcı
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam İlan</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalListings || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats?.pendingListings || 0} onay bekliyor
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">KYC Başvuruları</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.pendingKyc || 0}</div>
            <p className="text-xs text-muted-foreground">
              İncelenmeyi bekliyor
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Kullanıcı Yönetimi
            </CardTitle>
            <CardDescription>
              Kullanıcıları görüntüleyin ve yönetin.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/admin/users">
              <Button className="w-full">
                Kullanıcıları Gör
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              İlan Onayları
            </CardTitle>
            <CardDescription>
              Bekleyen ilanları inceleyin ve onaylayın.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/admin/listings">
              <Button className="w-full">
                İlanları Gör
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              KYC Doğrulama
            </CardTitle>
            <CardDescription>
              KYC başvurularını inceleyin ve onaylayın.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/admin/kyc">
              <Button className="w-full">
                Başvuruları Gör
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Değerleme Yönetimi
            </CardTitle>
            <CardDescription>
              Sektör çarpanlarını ve değerleme istatistiklerini yönetin.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/admin/valuations">
              <Button className="w-full">
                Değerlemeleri Yönet
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
