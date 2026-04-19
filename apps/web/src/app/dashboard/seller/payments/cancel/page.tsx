'use client';

import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { XCircle, ArrowLeft, CreditCard } from 'lucide-react';

export default function PaymentCancelPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6 text-center">
          <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-8 h-8 text-orange-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Ödeme İptal Edildi
          </h1>
          <p className="text-slate-600 mb-6">
            Ödeme işlemi iptal edildi. Tekrar denemek ister misiniz?
          </p>

          <div className="bg-slate-100 p-4 rounded-lg mb-6 text-left">
            <div className="flex items-center gap-3 mb-3">
              <CreditCard className="w-5 h-5 text-slate-600" />
              <span className="font-medium text-slate-900">İlan Yayınlama Ücreti</span>
            </div>
            <p className="text-sm text-slate-600">
              İlanınızı yayınlamak için ödeme yapmanız gerekmektedir. Ödeme
              yapmadığınız sürece ilanınız taslak olarak kalacaktır.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Link
              href="/dashboard/seller/listings"
              className="w-full bg-slate-900 text-white py-3 px-4 rounded-lg hover:bg-slate-800 transition-colors text-center font-medium"
            >
              İlanlarıma Dön
            </Link>
            <Link
              href="/dashboard/seller/payments"
              className="w-full bg-white text-slate-700 border border-slate-300 py-3 px-4 rounded-lg hover:bg-slate-50 transition-colors text-center font-medium flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Ödemelere Git
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
