'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2, Loader2, AlertCircle } from 'lucide-react';

/**
 * Payment Success Component
 * Shows success message and handles redirect after payment
 */
export function PaymentSuccess() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Verify payment status
    const verifyPayment = async () => {
      try {
        const paymentIntent = searchParams.get('payment_intent');
        const paymentIntentClientSecret = searchParams.get('payment_intent_client_secret');

        if (!paymentIntent || !paymentIntentClientSecret) {
          setError('Ödeme bilgileri bulunamadı');
          setLoading(false);
          return;
        }

        // Payment is successful (Stripe redirected here)
        setLoading(false);
      } catch (err: any) {
        setError(err.message || 'Ödeme doğrulanırken bir hata oluştu');
        setLoading(false);
      }
    };

    verifyPayment();
  }, [searchParams]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <Loader2 className="w-12 h-12 animate-spin text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900">
              Ödeme Doğrulanıyor...
            </h3>
            <p className="text-slate-600 mt-2">
              Lütfen bekleyin, ödemeniz doğrulanıyor.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Ödeme Doğrulanamadı
            </h3>
            <p className="text-slate-600 mb-4">{error}</p>
            <div className="flex gap-3">
              <Link
                href="/dashboard/seller/payments"
                className="flex-1 bg-slate-900 text-white py-2 px-4 rounded-lg hover:bg-slate-800 transition-colors text-center"
              >
                Ödemelere Dön
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Ödeme Başarılı!
          </h1>
          <p className="text-slate-600 mb-6">
            Ödemeniz başarıyla alındı. İşleminiz en kısa sürede tamamlanacak.
          </p>

          <div className="bg-slate-100 p-4 rounded-lg mb-6">
            <h4 className="font-medium text-slate-900 mb-2">Sıradaki Adımlar:</h4>
            <ul className="text-sm text-slate-600 space-y-1 text-left">
              <li>• İlanınız onay sürecine alındı</li>
              <li>• Onaylandığında yayına alınacak</li>
              <li>• E-posta ile bilgilendirileceksiniz</li>
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <Link
              href="/dashboard/seller/listings"
              className="w-full bg-slate-900 text-white py-3 px-4 rounded-lg hover:bg-slate-800 transition-colors text-center font-medium"
            >
              İlanlarıma Git
            </Link>
            <Link
              href="/dashboard/seller/payments"
              className="w-full bg-white text-slate-700 border border-slate-300 py-3 px-4 rounded-lg hover:bg-slate-50 transition-colors text-center font-medium"
            >
              Ödeme Geçmişim
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default PaymentSuccess;
