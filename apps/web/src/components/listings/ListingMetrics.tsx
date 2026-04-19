'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  BarChart3,
  Activity,
  Calendar,
} from 'lucide-react';

interface Financials {
  mrr?: number;
  arr?: number;
  growthRate?: number;
  profitMargin?: number;
  churnRate?: number;
  ltv?: number;
  cac?: number;
}

interface Metrics {
  activeUsers?: number;
  totalCustomers?: number;
  traffic?: {
    monthly?: number;
  };
}

interface ListingMetricsProps {
  financials?: Financials;
  metrics?: Metrics;
  techStack?: string[];
  employeeCount?: string;
  yearFounded?: number;
}

export function ListingMetrics({
  financials,
  metrics,
  techStack = [],
  employeeCount,
  yearFounded,
}: ListingMetricsProps) {
  const formatCurrency = (value?: number) => {
    if (value === undefined || value === null) return 'N/A';
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatNumber = (value?: number) => {
    if (value === undefined || value === null) return 'N/A';
    return new Intl.NumberFormat('tr-TR').format(value);
  };

  const formatPercent = (value?: number) => {
    if (value === undefined || value === null) return 'N/A';
    return `%${value}`;
  };

  return (
    <div className="space-y-6">
      {/* Financial Metrics */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600" />
            Finansal Metrikler
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Aylık Tekrarlayan Gelir (MRR)</p>
              <p className="text-xl font-semibold">{formatCurrency(financials?.mrr)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Yıllık Tekrarlayan Gelir (ARR)</p>
              <p className="text-xl font-semibold">{formatCurrency(financials?.arr)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Büyüme Oranı</p>
              <div className="flex items-center gap-1">
                <p className="text-xl font-semibold">{formatPercent(financials?.growthRate)}</p>
                {financials?.growthRate && financials.growthRate > 0 && (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                )}
                {financials?.growthRate && financials.growthRate < 0 && (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                )}
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Kar Marjı</p>
              <p className="text-xl font-semibold">{formatPercent(financials?.profitMargin)}</p>
            </div>
            {financials?.ltv && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Müşteri Yaşam Boyu Değeri (LTV)</p>
                <p className="text-xl font-semibold">{formatCurrency(financials.ltv)}</p>
              </div>
            )}
            {financials?.cac && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Müşteri Edinme Maliyeti (CAC)</p>
                <p className="text-xl font-semibold">{formatCurrency(financials.cac)}</p>
              </div>
            )}
            {financials?.churnRate !== undefined && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Churn Oranı</p>
                <p className="text-xl font-semibold">{formatPercent(financials.churnRate)}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Business Metrics */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            İşletme Metrikleri
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            {metrics?.activeUsers !== undefined && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Aktif Kullanıcılar</p>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <p className="text-xl font-semibold">{formatNumber(metrics.activeUsers)}</p>
                </div>
              </div>
            )}
            {metrics?.totalCustomers !== undefined && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Toplam Müşteri</p>
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <p className="text-xl font-semibold">{formatNumber(metrics.totalCustomers)}</p>
                </div>
              </div>
            )}
            {metrics?.traffic?.monthly !== undefined && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Aylık Trafik</p>
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <p className="text-xl font-semibold">{formatNumber(metrics.traffic.monthly)}</p>
                </div>
              </div>
            )}
            {employeeCount && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Çalışan Sayısı</p>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <p className="text-xl font-semibold">{employeeCount}</p>
                </div>
              </div>
            )}
            {yearFounded && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Kuruluş Yılı</p>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <p className="text-xl font-semibold">{yearFounded}</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tech Stack */}
      {techStack.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Teknoloji Stack</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {techStack.map((tech) => (
                <Badge key={tech} variant="secondary">
                  {tech}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
