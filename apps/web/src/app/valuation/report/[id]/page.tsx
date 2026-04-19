'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader2, AlertCircle, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ValuationReport } from '@/components/valuation/ValuationReport';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { valuationApi } from '@/lib/api';

export default function ValuationReportPage() {
  const params = useParams();
  const id = params.id as string;
  
  const [valuation, setValuation] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchValuation() {
      try {
        const response = await valuationApi.getPublicValuation(id);
        setValuation(response);
      } catch (err: any) {
        setError(err.message || 'Değerleme raporu yüklenirken bir hata oluştu');
      } finally {
        setIsLoading(false);
      }
    }

    if (id) {
      fetchValuation();
    }
  }, [id]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Rapor yükleniyor...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !valuation) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                Hata
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Alert variant="destructive">
                <AlertDescription>
                  {error || 'Değerleme raporu bulunamadı'}
                </AlertDescription>
              </Alert>
              <Button
                className="w-full mt-4"
                onClick={() => window.location.href = '/valuation'}
              >
                Değerleme Aracına Dön
              </Button>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">Değerleme Raporu</h1>
                  <p className="text-sm text-muted-foreground">
                    Rapor No: {id}
                  </p>
                </div>
              </div>
            </div>

            {/* Report */}
            <ValuationReport
              result={valuation.report}
              inputs={valuation.inputs}
              valuationId={id}
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
