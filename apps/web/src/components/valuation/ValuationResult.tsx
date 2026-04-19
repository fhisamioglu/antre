'use client';

import React from 'react';
import { DollarSign, TrendingUp, Target, Shield, Copy, Share2, FileText, CheckCircle2, AlertCircle, HelpCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface ValuationResultProps {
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
    timestamp: string;
  };
  valuationId?: string;
  onDownloadPDF?: () => void;
  onViewReport?: () => void;
}

export function ValuationResult({ result, valuationId, onDownloadPDF, onViewReport }: ValuationResultProps) {
  const [copied, setCopied] = React.useState(false);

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

  const copyShareLink = () => {
    if (valuationId) {
      const link = `${window.location.origin}/valuation/report/${valuationId}`;
      navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getConfidenceColor = (level: string) => {
    switch (level) {
      case 'high':
        return 'bg-green-500';
      case 'medium':
        return 'bg-yellow-500';
      case 'low':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getConfidenceBadge = (level: string) => {
    switch (level) {
      case 'high':
        return <Badge variant="default" className="bg-green-500/10 text-green-600 border-green-200">Yüksek</Badge>;
      case 'medium':
        return <Badge variant="default" className="bg-yellow-500/10 text-yellow-600 border-yellow-200">Orta</Badge>;
      case 'low':
        return <Badge variant="default" className="bg-red-500/10 text-red-600 border-red-200">Düşük</Badge>;
      default:
        return <Badge variant="secondary">Bilinmiyor</Badge>;
    }
  };

  const getAdjustmentIcon = (value: number) => {
    if (value > 0) return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (value < 0) return <TrendingUp className="h-4 w-4 text-red-500 rotate-180" />;
    return <div className="h-4 w-4" />;
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Main Valuation Card */}
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-background to-background">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="h-6 w-6 text-primary" />
                <CardTitle className="text-2xl">Tahmini Değerleme</CardTitle>
              </div>
              <div className="flex gap-2">
                {onViewReport && (
                  <Button variant="outline" size="sm" onClick={onViewReport}>
                    <FileText className="mr-2 h-4 w-4" />
                    Detaylı Rapor
                  </Button>
                )}
                {valuationId && (
                  <Button variant="outline" size="sm" onClick={copyShareLink}>
                    {copied ? <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" /> : <Share2 className="mr-2 h-4 w-4" />}
                    {copied ? 'Kopyalandı' : 'Paylaş'}
                  </Button>
                )}
              </div>
            </div>
            <CardDescription>
              {new Date(result.timestamp).toLocaleDateString('tr-TR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Estimated Value */}
            <div className="text-center py-6">
              <p className="text-sm text-muted-foreground mb-2">İşletmenizin Tahmini Değeri</p>
              <h2 className="text-5xl font-bold text-primary mb-4">
                {formatCurrency(result.estimatedValue)}
              </h2>
              <div className="flex items-center justify-center gap-4 text-sm">
                <span className="text-muted-foreground">
                  Aralık: {formatCurrency(result.valuationRange.low)} - {formatCurrency(result.valuationRange.high)}
                </span>
              </div>
            </div>

            <Separator />

            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">ARR</p>
                <p className="text-lg font-semibold">{formatCurrency(result.arr)}</p>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">MRR</p>
                <p className="text-lg font-semibold">{formatCurrency(result.mrr)}</p>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Çarpan</p>
                <p className="text-lg font-semibold">{result.multiple.toFixed(2)}x</p>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Yöntem</p>
                <p className="text-lg font-semibold">Gelir Çarpanı</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Adjustments Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Target className="h-5 w-5 text-primary" />
                Çarpan Ayarlamaları
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  {getAdjustmentIcon(result.adjustments.growth)}
                  <span className="text-sm">Büyüme Etkisi</span>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant={result.adjustments.growth >= 0 ? 'default' : 'destructive'}>
                      {result.adjustments.growth > 0 ? '+' : ''}{result.adjustments.growth.toFixed(2)}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Yıllık büyüme oranınıza göre çarpan ayarlaması</p>
                  </TooltipContent>
                </Tooltip>
              </div>

              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  {getAdjustmentIcon(result.adjustments.profit)}
                  <span className="text-sm">Karlılık Etkisi</span>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant={result.adjustments.profit >= 0 ? 'default' : 'destructive'}>
                      {result.adjustments.profit > 0 ? '+' : ''}{result.adjustments.profit.toFixed(2)}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Kar marjınıza göre çarpan ayarlaması</p>
                  </TooltipContent>
                </Tooltip>
              </div>

              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  {getAdjustmentIcon(result.adjustments.churn)}
                  <span className="text-sm">Churn Etkisi</span>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant={result.adjustments.churn >= 0 ? 'default' : 'destructive'}>
                      {result.adjustments.churn > 0 ? '+' : ''}{result.adjustments.churn.toFixed(2)}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Müşteri kayıp oranınıza göre çarpan ayarlaması</p>
                  </TooltipContent>
                </Tooltip>
              </div>

              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  {getAdjustmentIcon(result.adjustments.unitEconomics)}
                  <span className="text-sm">Birim Ekonomisi</span>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant={result.adjustments.unitEconomics >= 0 ? 'default' : 'destructive'}>
                      {result.adjustments.unitEconomics > 0 ? '+' : ''}{result.adjustments.unitEconomics.toFixed(2)}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>LTV/CAC oranınıza göre çarpan ayarlaması</p>
                  </TooltipContent>
                </Tooltip>
              </div>

              <Separator />

              <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg">
                <span className="font-medium">Temel Çarpan</span>
                <span className="font-semibold">{result.baseMultiple.toFixed(2)}x</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg">
                <span className="font-medium">Son Çarpan</span>
                <span className="font-semibold text-primary">{result.multiple.toFixed(2)}x</span>
              </div>
            </CardContent>
          </Card>

          {/* Confidence Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Shield className="h-5 w-5 text-primary" />
                Güven Düzeyi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Güven Skoru</span>
                {getConfidenceBadge(result.confidence.level)}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>{Math.round(result.confidence.score * 100)}%</span>
                </div>
                <Progress
                  value={result.confidence.score * 100}
                  className="h-2"
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-medium flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Hesaplama Faktörleri
                </p>
                <ul className="space-y-2">
                  {result.confidence.factors.map((factor, index) => (
                    <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      {factor}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-start gap-2 p-3 bg-yellow-500/10 rounded-lg">
                <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-yellow-700">
                  Bu değerleme tahmini bir hesaplamadır ve gerçek piyasa değerini yansıtmayabilir. 
                  Daha doğru bir değerlendirme için profesyonel danışmanlık almanızı öneririz.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        {onDownloadPDF && (
          <div className="flex justify-center">
            <Button onClick={onDownloadPDF} size="lg">
              <FileText className="mr-2 h-4 w-4" />
              PDF Raporu İndir
            </Button>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
