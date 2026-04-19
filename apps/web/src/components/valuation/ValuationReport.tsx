'use client';

import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import {
  FileText,
  Download,
  TrendingUp,
  DollarSign,
  Target,
  Shield,
  Building2,
  Calendar,
  Hash,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { IndustryComparison } from './IndustryComparison';

interface ValuationReportProps {
  result: {
    estimatedValue: number;
    valuationRange: {
      low: number;
      high: number;
    };
    arr: number;
    mrr: number;
    multiple: number;
    baseMultiple: number;
    adjustments: {
      growth: number;
      profit: number;
      churn: number;
      unitEconomics: number;
    };
    method: string;
    confidence: {
      score: number;
      level: 'low' | 'medium' | 'high';
      factors: string[];
    };
    industryComparison: {
      industry: string;
      low: number;
      median: number;
      high: number;
      isSelected: boolean;
    }[];
    timestamp: string;
  };
  inputs: {
    mrr: number;
    growthRate: number;
    churnRate?: number;
    profitMargin?: number;
    industry: string;
    customerCount?: number;
    cac?: number;
    ltv?: number;
  };
  valuationId: string;
}

export function ValuationReport({ result, inputs, valuationId }: ValuationReportProps) {
  const reportRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: reportRef,
    documentTitle: `Antre-Değerleme-Raporu-${valuationId}`,
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('tr-TR').format(value);
  };

  const getConfidenceBadge = (level: string) => {
    switch (level) {
      case 'high':
        return <Badge className="bg-green-500/10 text-green-600 border-green-200">Yüksek</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-200">Orta</Badge>;
      case 'low':
        return <Badge className="bg-red-500/10 text-red-600 border-red-200">Düşük</Badge>;
      default:
        return <Badge variant="secondary">Bilinmiyor</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="flex justify-end gap-2">
        <Button onClick={handlePrint} variant="outline">
          <Download className="mr-2 h-4 w-4" />
          PDF İndir
        </Button>
      </div>

      {/* Print Content */}
      <div ref={reportRef} className="space-y-6 bg-white p-8 print:p-4">
        {/* Header */}
        <div className="border-b pb-6 print:break-inside-avoid">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-primary">Antre Değerleme Raporu</h1>
              <p className="text-muted-foreground mt-1">Profesyonel İşletme Değerleme Analizi</p>
            </div>
            <div className="text-right text-sm text-muted-foreground">
              <p>Rapor No: {valuationId}</p>
              <p>Tarih: {new Date(result.timestamp).toLocaleDateString('tr-TR')}</p>
            </div>
          </div>
        </div>

        {/* Executive Summary */}
        <Card className="print:break-inside-avoid">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Özet Bilgiler
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-6 bg-primary/5 rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">Tahmini Değer</p>
                <p className="text-3xl font-bold text-primary">
                  {formatCurrency(result.estimatedValue)}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Aralık: {formatCurrency(result.valuationRange.low)} - {formatCurrency(result.valuationRange.high)}
                </p>
              </div>

              <div className="text-center p-6 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">ARR</p>
                <p className="text-3xl font-semibold">{formatCurrency(result.arr)}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  MRR: {formatCurrency(result.mrr)}
                </p>
              </div>

              <div className="text-center p-6 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">Çarpan</p>
                <p className="text-3xl font-semibold">{result.multiple.toFixed(2)}x</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Temel: {result.baseMultiple.toFixed(2)}x
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Input Summary */}
        <Card className="print:break-inside-avoid">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Hash className="h-5 w-5 text-primary" />
              Girdi Verileri
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 border rounded-lg">
                <p className="text-xs text-muted-foreground">MRR</p>
                <p className="font-semibold">{formatCurrency(inputs.mrr)}</p>
              </div>
              <div className="p-4 border rounded-lg">
                <p className="text-xs text-muted-foreground">Büyüme Oranı</p>
                <p className="font-semibold">%{inputs.growthRate}</p>
              </div>
              <div className="p-4 border rounded-lg">
                <p className="text-xs text-muted-foreground">Sektör</p>
                <p className="font-semibold">{inputs.industry}</p>
              </div>
              <div className="p-4 border rounded-lg">
                <p className="text-xs text-muted-foreground">Churn Oranı</p>
                <p className="font-semibold">%{inputs.churnRate || 5}</p>
              </div>
              {inputs.profitMargin !== undefined && (
                <div className="p-4 border rounded-lg">
                  <p className="text-xs text-muted-foreground">Kar Marjı</p>
                  <p className="font-semibold">%{inputs.profitMargin}</p>
                </div>
              )}
              {inputs.customerCount !== undefined && (
                <div className="p-4 border rounded-lg">
                  <p className="text-xs text-muted-foreground">Müşteri Sayısı</p>
                  <p className="font-semibold">{formatNumber(inputs.customerCount)}</p>
                </div>
              )}
              {inputs.cac !== undefined && (
                <div className="p-4 border rounded-lg">
                  <p className="text-xs text-muted-foreground">CAC</p>
                  <p className="font-semibold">{formatCurrency(inputs.cac)}</p>
                </div>
              )}
              {inputs.ltv !== undefined && (
                <div className="p-4 border rounded-lg">
                  <p className="text-xs text-muted-foreground">LTV</p>
                  <p className="font-semibold">{formatCurrency(inputs.ltv)}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Valuation Methodology */}
        <Card className="print:break-inside-avoid">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Değerleme Metodolojisi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Bu değerleme, gelir çarpanı yöntemi kullanılarak hesaplanmıştır. İşletmenizin
              yıllır tekrarlayan geliri (ARR), sektör ortalaması çarpanı ve çeşitli ayarlamalar
              kullanılarak tahmini bir değer belirlenmiştir.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="font-medium flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Çarpan Ayarlamaları
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between p-2 bg-muted/50 rounded">
                    <span className="text-sm">Büyüme Etkisi</span>
                    <span className={result.adjustments.growth >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {result.adjustments.growth > 0 ? '+' : ''}{result.adjustments.growth.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between p-2 bg-muted/50 rounded">
                    <span className="text-sm">Karlılık Etkisi</span>
                    <span className={result.adjustments.profit >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {result.adjustments.profit > 0 ? '+' : ''}{result.adjustments.profit.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between p-2 bg-muted/50 rounded">
                    <span className="text-sm">Churn Etkisi</span>
                    <span className={result.adjustments.churn >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {result.adjustments.churn > 0 ? '+' : ''}{result.adjustments.churn.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between p-2 bg-muted/50 rounded">
                    <span className="text-sm">Birim Ekonomisi</span>
                    <span className={result.adjustments.unitEconomics >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {result.adjustments.unitEconomics > 0 ? '+' : ''}{result.adjustments.unitEconomics.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Güven Analizi
                </h4>
                <div className="p-4 bg-muted/50 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Güven Seviyesi</span>
                    {getConfidenceBadge(result.confidence.level)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>Skor</span>
                      <span>%{Math.round(result.confidence.score * 100)}</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${result.confidence.score * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Industry Comparison */}
        <div className="print:break-inside-avoid">
          <IndustryComparison
            data={result.industryComparison}
            selectedIndustry={inputs.industry}
          />
        </div>

        {/* Disclaimer */}
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg print:break-inside-avoid">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <h4 className="font-medium text-yellow-800">Sorumluluk Reddi</h4>
              <p className="text-sm text-yellow-700">
                Bu değerleme raporu, sağlanan verilere dayalı tahmini bir hesaplamadır ve
                gerçek piyasa değerini yansıtmayabilir. Gerçek işletme değeri, piyasa koşulları,
                rekabet durumu, fikri mülkiyet varlıkları ve diğer birçok faktöre bağlı olarak
                değişebilir. Satış veya yatırım kararları vermeden önce profesyonel bir
                değerleme uzmanına danışmanızı öneririz.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground pt-6 border-t print:break-inside-avoid">
          <p>Bu rapor Antre tarafından otomatik olarak oluşturulmuştur.</p>
          <p className="mt-1">www.antre.co | destek@antre.co</p>
        </div>
      </div>
    </div>
  );
}
