'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { offersApi } from '@/lib/api';

interface MakeOfferModalProps {
  listingId: string;
  listingTitle: string;
  askingPrice: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function MakeOfferModal({
  listingId,
  listingTitle,
  askingPrice,
  isOpen,
  onClose,
  onSuccess,
}: MakeOfferModalProps) {
  const [amount, setAmount] = useState('');
  const [terms, setTerms] = useState('');
  const [ndaAgreed, setNdaAgreed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^\d]/g, '');
    setAmount(value);
  };

  const getFormattedAmount = () => {
    if (!amount) return '';
    return new Intl.NumberFormat('tr-TR').format(parseInt(amount));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!amount || parseInt(amount) <= 0) {
      setError('Lütfen geçerli bir teklif tutarı girin');
      return;
    }

    if (!ndaAgreed) {
      setError('Devam etmek için gizlilik sözleşmesini kabul etmelisiniz');
      return;
    }

    setIsLoading(true);

    try {
      await offersApi.create({
        listingId,
        amount: parseInt(amount),
        currency: 'USD',
        terms: terms || undefined,
      });

      // Reset form
      setAmount('');
      setTerms('');
      setNdaAgreed(false);

      onSuccess?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Teklif gönderilirken bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setAmount('');
      setTerms('');
      setNdaAgreed(false);
      setError(null);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Teklif Yap</DialogTitle>
          <DialogDescription>
            "{listingTitle}" ilanına teklif yapıyorsunuz
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label htmlFor="amount">Teklif Tutarı (USD)</Label>
              <span className="text-sm text-muted-foreground">
                İstenen: ${askingPrice.toLocaleString('tr-TR')}
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                $
              </span>
              <Input
                id="amount"
                type="text"
                inputMode="numeric"
                placeholder="Teklif tutarını girin"
                value={getFormattedAmount()}
                onChange={handleAmountChange}
                className="pl-8"
                disabled={isLoading}
              />
            </div>
            {amount && (
              <p className="text-sm text-muted-foreground">
                {new Intl.NumberFormat('tr-TR', {
                  style: 'currency',
                  currency: 'USD',
                }).format(parseInt(amount))}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="terms">Şartlar ve Koşullar (İsteğe Bağlı)</Label>
            <Textarea
              id="terms"
              placeholder="Teklifinize özel şartlar ekleyebilirsiniz..."
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              rows={4}
              disabled={isLoading}
            />
          </div>

          <div className="flex items-start space-x-3">
            <input
              id="nda"
              type="checkbox"
              checked={ndaAgreed}
              onChange={(e) => setNdaAgreed(e.target.checked)}
              disabled={isLoading}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
            />
            <div className="space-y-1">
              <Label
                htmlFor="nda"
                className="text-sm font-medium leading-none cursor-pointer"
              >
                Gizlilik Sözleşmesini Kabul Ediyorum
              </Label>
              <p className="text-sm text-muted-foreground">
                Bu işletme hakkındaki tüm bilgilerin gizli kalacağını ve
                izinsiz paylaşılmayacağını kabul ediyorum.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              İptal
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Gönderiliyor...
                </>
              ) : (
                'Teklifi Gönder'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
