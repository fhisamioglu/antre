'use client';

import { useState } from 'react';
import { StripeCheckout, PaymentForm } from './StripeCheckout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle2, CreditCard, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ListingPaymentFormProps {
  listingId: string;
  listingTitle: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
}

/**
 * Listing Fee Payment Form
 * Handles payment for listing publication ($50)
 */
export function ListingPaymentForm({
  listingId,
  listingTitle,
  onSuccess,
  onCancel,
}: ListingPaymentFormProps) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentComplete, setPaymentComplete] = useState(false);

  const startPayment = async () => {
    setLoading(true);
    setError(null);

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/api/payments/create-listing-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ listingId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Ödeme başlatılırken bir hata oluştu');
      }

      setClientSecret(data.clientSecret);
    } catch (err: any) {
      setError(err.message || 'Ödeme başlatılırken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = () => {
    setPaymentComplete(true);
    onSuccess?.();
  };

  const handlePaymentError = (errorMessage: string) => {
    setError(errorMessage);
  };

  // Success state
  if (paymentComplete) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="pt-6 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            Ödeme Başarılı!
          </h3>
          <p className="text-slate-600 mb-4">
            Ödemeniz başarıyla alındı. İlanınız kısa süre içinde yayına alınacak.
          </p>
          <button
            onClick={onSuccess}
            className="w-full bg-slate-900 text-white py-2 px-4 rounded-lg hover:bg-slate-800 transition-colors"
          >
            Panele Dön
          </button>
        </CardContent>
      </Card>
    );
  }

  // Payment form with Stripe
  if (clientSecret) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Ödeme Bilgileri</CardTitle>
          <CardDescription>
            İlan yayınlama ücreti: <span className="font-semibold">$50.00</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <StripeCheckout clientSecret={clientSecret}>
            <PaymentForm
              onSuccess={handlePaymentSuccess}
              onError={handlePaymentError}
              buttonText="$50.00 Öde"
              processingText="İşleniyor..."
            />
          </StripeCheckout>

          <button
            onClick={() => setClientSecret(null)}
            className="w-full mt-3 text-slate-600 py-2 px-4 rounded-lg hover:bg-slate-100 transition-colors text-sm"
          >
            İptal
          </button>
        </CardContent>
      </Card>
    );
  }

  // Initial state - show payment info and start button
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="w-5 h-5" />
          İlan Yayınlama Ücreti
        </CardTitle>
        <CardDescription>
          {listingTitle}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="bg-slate-50 p-4 rounded-lg">
          <div className="flex justify-between items-center mb-2">
            <span className="text-slate-600">İlan Yayınlama Ücreti</span>
            <span className="font-semibold">$50.00</span>
          </div>
          <div className="text-sm text-slate-500">
            <ul className="space-y-1 list-disc list-inside">
              <li>Sınırsız görüntülenme</li>
              <li>Teklif alma imkanı</li>
              <li>Detaylı analizler</li>
              <li>30 günlük yayın süresi</li>
            </ul>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2 px-4 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            İptal
          </button>
          <button
            onClick={startPayment}
            disabled={loading}
            className="flex-1 bg-slate-900 text-white py-2 px-4 rounded-lg
              hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed
              transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Yükleniyor...
              </>
            ) : (
              'Ödemeye Geç'
            )}
          </button>
        </div>

        <p className="text-xs text-slate-500 text-center">
          Ödeme işlemi Stripe tarafından güvenli bir şekilde işlenmektedir.
          Kart bilgileriniz sunucularımızda saklanmaz.
        </p>
      </CardContent>
    </Card>
  );
}

export default ListingPaymentForm;
