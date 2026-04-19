'use client';

import { PaymentHistory } from '@/components/payment/PaymentHistory';

export default function SellerPaymentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Ödemelerim</h1>
        <p className="text-slate-600 mt-1">
          Tüm ödeme geçmişinizi ve faturalarınızı görüntüleyin.
        </p>
      </div>

      <PaymentHistory />
    </div>
  );
}
