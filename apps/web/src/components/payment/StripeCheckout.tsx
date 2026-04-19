'use client';

import { ReactNode } from 'react';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import {
  Elements,
  ElementsConsumer,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';

// Initialize Stripe - only load once
let stripePromise: Promise<Stripe | null>;

export function getStripe() {
  if (!stripePromise) {
    const key = process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY;
    if (!key) {
      console.error('Stripe public key is not configured');
    }
    stripePromise = loadStripe(key || '');
  }
  return stripePromise;
}

interface StripeCheckoutProps {
  clientSecret: string;
  children: ReactNode;
}

/**
 * Stripe Elements wrapper component
 * Provides Stripe context for payment forms
 */
export function StripeCheckout({ clientSecret, children }: StripeCheckoutProps) {
  const options = {
    clientSecret,
    appearance: {
      theme: 'stripe' as const,
      variables: {
        colorPrimary: '#0f172a',
        colorBackground: '#ffffff',
        colorText: '#1e293b',
        colorDanger: '#ef4444',
        fontFamily: 'ui-sans-serif, system-ui, sans-serif',
        borderRadius: '8px',
      },
    },
    locale: 'tr' as const,
  };

  return (
    <Elements stripe={getStripe()} options={options}>
      {children}
    </Elements>
  );
}

interface PaymentFormProps {
  onSuccess: () => void;
  onError: (error: string) => void;
  buttonText?: string;
  processingText?: string;
}

/**
 * Reusable payment form using Stripe Payment Element
 */
export function PaymentForm({
  onSuccess,
  onError,
  buttonText = 'Ödemeyi Tamamla',
  processingText = 'İşleniyor...',
}: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      onError('Stripe henüz yüklenmedi');
      return;
    }

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/dashboard/seller/payments/success`,
      },
      redirect: 'if_required',
    });

    if (error) {
      onError(error.message || 'Ödeme işlemi başarısız oldu');
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      onSuccess();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="p-4 border rounded-lg bg-white">
        <PaymentElement
          options={{
            layout: {
              type: 'tabs',
              defaultCollapsed: false,
            },
          }}
        />
      </div>

      <button
        type="submit"
        disabled={!stripe}
        className="w-full bg-slate-900 text-white py-3 px-4 rounded-lg font-medium
          hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed
          transition-colors"
      >
        {!stripe ? processingText : buttonText}
      </button>
    </form>
  );
}

export { ElementsConsumer, useStripe, useElements };
