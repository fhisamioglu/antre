'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Calculator, TrendingUp, Users, DollarSign, Percent, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { valuationApi } from '@/lib/api';
import { Alert, AlertDescription } from '@/components/ui/alert';
export interface ValuationFormData {
  mrr: number;
  growthRate: number;
  churnRate?: number;
  profitMargin?: number;
  industry: string;
  customerCount?: number;
  cac?: number;
  ltv?: number;
}

interface IndustryMultiplier {
  industry: string;
  lowMultiple: number;
  medianMultiple: number;
  highMultiple: number;
}

interface ValuationFormProps {
  onValuationComplete: (result: any) => void;
  sessionId?: string;
}

export function ValuationForm({ onValuationComplete, sessionId }: ValuationFormProps) {
  const [industries, setIndustries] = useState<IndustryMultiplier[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingIndustries, setIsFetchingIndustries] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ValuationFormData>({
    defaultValues: {
      mrr: 0,
      growthRate: 0,
      churnRate: 5,
      profitMargin: 20,
      industry: '',
      customerCount: undefined,
      cac: undefined,
      ltv: undefined,
    },
  });

  const mrr = watch('mrr');
  const arr = mrr ? mrr * 12 : 0;

  useEffect(() => {
    async function fetchIndustries() {
      try {
        const response = await valuationApi.getMultipliers();
        setIndustries(response.multipliers);
      } catch (err) {
        console.error('Failed to fetch industries:', err);
        setError('Sektörler yüklenirken bir hata oluştu');
      } finally {
        setIsFetchingIndustries(false);
      }
    }

    fetchIndustries();
  }, []);

  const onSubmit = async (data: ValuationFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await valuationApi.calculate({
        ...data,
        sessionId,
      });
      onValuationComplete(response);
    } catch (err: any) {
      setError(err.message || 'Değerleme hesaplanırken bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" />
          İşletme Değerleme Formu
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Revenue Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Gelir Bilgileri
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="mrr">
                  Aylık Tekrarlayan Gelir (MRR) *
                  <span className="text-xs text-muted-foreground ml-1">USD</span>
                </Label>
                <Input
                  id="mrr"
                  type="number"
                  placeholder="örn: 50000"
                  {...register('mrr', { valueAsNumber: true })}
                />
                {errors.mrr && (
                  <p className="text-sm text-destructive">{errors.mrr.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="arr">
                  Yıllık Tekrarlayan Gelir (ARR)
                  <span className="text-xs text-muted-foreground ml-1">USD</span>
                </Label>
                <Input
                  id="arr"
                  type="text"
                  value={arr > 0 ? formatCurrency(arr) : '-'}
                  disabled
                  className="bg-muted"
                />
              </div>
            </div>
          </div>

          {/* Growth & Industry Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Büyüme ve Sektör
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="growthRate">
                  Yıllık Büyüme Oranı *
                  <span className="text-xs text-muted-foreground ml-1">%</span>
                </Label>
                <Input
                  id="growthRate"
                  type="number"
                  placeholder="örn: 25"
                  {...register('growthRate', { valueAsNumber: true })}
                />
                {errors.growthRate && (
                  <p className="text-sm text-destructive">{errors.growthRate.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="industry">
                  Sektör *
                </Label>
                <Select
                  disabled={isFetchingIndustries}
                  onValueChange={(value: string | null) => value && setValue('industry', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sektör seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    {industries.map((ind) => (
                      <SelectItem key={ind.industry} value={ind.industry}>
                        {ind.industry}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.industry && (
                  <p className="text-sm text-destructive">{errors.industry.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Metrics Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Percent className="h-4 w-4" />
              İşletme Metrikleri (Opsiyonel)
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="churnRate">
                  Müşteri Kayıp Oranı (Churn)
                  <span className="text-xs text-muted-foreground ml-1">%</span>
                </Label>
                <Input
                  id="churnRate"
                  type="number"
                  step="0.1"
                  placeholder="örn: 5"
                  {...register('churnRate', { valueAsNumber: true })}
                />
                {errors.churnRate && (
                  <p className="text-sm text-destructive">{errors.churnRate.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="profitMargin">
                  Kar Marjı
                  <span className="text-xs text-muted-foreground ml-1">%</span>
                </Label>
                <Input
                  id="profitMargin"
                  type="number"
                  step="0.1"
                  placeholder="örn: 20"
                  {...register('profitMargin', { valueAsNumber: true })}
                />
                {errors.profitMargin && (
                  <p className="text-sm text-destructive">{errors.profitMargin.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="customerCount">
                  Müşteri Sayısı
                </Label>
                <Input
                  id="customerCount"
                  type="number"
                  placeholder="örn: 500"
                  {...register('customerCount', { valueAsNumber: true })}
                />
              </div>
            </div>
          </div>

          {/* Unit Economics Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" />
              Birim Ekonomisi (Opsiyonel)
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cac">
                  Müşteri Edinme Maliyeti (CAC)
                  <span className="text-xs text-muted-foreground ml-1">USD</span>
                </Label>
                <Input
                  id="cac"
                  type="number"
                  placeholder="örn: 100"
                  {...register('cac', { valueAsNumber: true })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ltv">
                  Müşteri Yaşam Boyu Değeri (LTV)
                  <span className="text-xs text-muted-foreground ml-1">USD</span>
                </Label>
                <Input
                  id="ltv"
                  type="number"
                  placeholder="örn: 500"
                  {...register('ltv', { valueAsNumber: true })}
                />
              </div>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Hesaplanıyor...
              </>
            ) : (
              <>
                <Calculator className="mr-2 h-4 w-4" />
                Değerlemeyi Hesapla
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
