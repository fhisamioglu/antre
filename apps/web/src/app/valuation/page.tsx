'use client';

import React, { useState, useEffect } from 'react';
import { Calculator, TrendingUp, Shield, BarChart3, ArrowRight, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ValuationForm } from '@/components/valuation/ValuationForm';
import { ValuationResult } from '@/components/valuation/ValuationResult';
import { IndustryComparison } from '@/components/valuation/IndustryComparison';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

interface ValuationResult {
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
}

export default function ValuationPage() {
  const [result, setResult] = useState<ValuationResult | null>(null);
  const [valuationId, setValuationId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>('');
  const [inputs, setInputs] = useState<any>(null);

  useEffect(() => {
    // Generate a session ID for anonymous tracking
    const storedSessionId = sessionStorage.getItem('valuationSessionId');
    if (storedSessionId) {
      setSessionId(storedSessionId);
    } else {
      const newSessionId = Math.random().toString(36).substring(2, 15);
      sessionStorage.setItem('valuationSessionId', newSessionId);
      setSessionId(newSessionId);
    }
  }, []);

  const handleValuationComplete = (response: { result: ValuationResult; valuation: { id: string }; inputs?: any }) => {
    setResult(response.result);
    setValuationId(response.valuation.id);
    setInputs(response.inputs);
  };

  const scrollToCalculator = () => {
    document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-primary/10 via-primary/5 to-background pt-24 pb-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Sparkles className="h-4 w-4" />
              Ücretsiz Değerleme Aracı
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              İşletmenizin Değerini{' '}
              <span className="text-primary">Öğrenin</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Yapay zeka destekli değerleme aracımızla, işletmenizin tahmini piyasa değerini 
              dakikalar içinde öğrenin. Sektör standartlarına göre detaylı analiz ve karşılaştırma.
            </p>
            <Button size="lg" onClick={scrollToCalculator} className="gap-2">
              <Calculator className="h-5 w-5" />
              Hemen Hesapla
              <ArrowRight className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      {!result && (
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <Card className="bg-background">
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Calculator className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Gelişmiş Algoritma</h3>
                  <p className="text-sm text-muted-foreground">
                    Çok faktörlü değerleme modeli ile piyasa standartlarına uygun hesaplama
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-background">
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <BarChart3 className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Sektör Analizi</h3>
                  <p className="text-sm text-muted-foreground">
                    13 farklı sektör için karşılaştırmalı çarpan analizi
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-background">
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Güvenilir Sonuçlar</h3>
                  <p className="text-sm text-muted-foreground">
                    Veri kalitesine göre hesaplanan güven skoru
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      )}

      {/* Calculator Section */}
      <section id="calculator" className="py-16 flex-1">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            {!result ? (
              <div className="space-y-8">
                <div className="text-center">
                  <h2 className="text-2xl font-bold mb-2">Değerleme Hesaplayıcı</h2>
                  <p className="text-muted-foreground">
                    İşletmenizin finansal verilerini girerek tahmini değerini hesaplayın
                  </p>
                </div>
                <ValuationForm 
                  onValuationComplete={handleValuationComplete}
                  sessionId={sessionId}
                />
              </div>
            ) : (
              <div className="space-y-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold mb-1">Değerleme Sonuçları</h2>
                    <p className="text-muted-foreground">
                      İşletmeniz için hazırlanan detaylı analiz raporu
                    </p>
                  </div>
                  <Button variant="outline" onClick={() => setResult(null)}>
                    Yeni Hesaplama
                  </Button>
                </div>

                <ValuationResult
                  result={result}
                  valuationId={valuationId || undefined}
                  onViewReport={() => {
                    if (valuationId) {
                      window.open(`/valuation/report/${valuationId}`, '_blank');
                    }
                  }}
                />

                {result.industryComparison && (
                  <IndustryComparison
                    data={result.industryComparison}
                    selectedIndustry={inputs?.industry || ''}
                  />
                )}

                <div className="text-center pt-8">
                  <p className="text-muted-foreground mb-4">
                    Daha detaylı bir değerlendirme mi istiyorsunuz?
                  </p>
                  <Button size="lg" onClick={() => window.location.href = '/auth/register'}>
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Satışa Çıkın
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How It Works */}
      {!result && (
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-center mb-12">Nasıl Çalışır?</h2>
              <div className="space-y-8">
                {[
                  {
                    step: '1',
                    title: 'Verilerinizi Girin',
                    description: 'MRR, büyüme oranı, sektör gibi temel finansal verilerinizi girin.',
                  },
                  {
                    step: '2',
                    title: 'Analiz Edin',
                    description: 'Algoritmamız sektör çarpanlarına göre detaylı analiz yapar.',
                  },
                  {
                    step: '3',
                    title: 'Sonuçları Görün',
                    description: 'Tahmini değerlemenizi ve sektör karşılaştırmasını görün.',
                  },
                ].map((item) => (
                  <div key={item.step} className="flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">{item.title}</h3>
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}
