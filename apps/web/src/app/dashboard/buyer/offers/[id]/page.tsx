'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { OfferStatusBadge } from '@/components/offers/OfferStatusBadge';
import { offersApi } from '@/lib/api';
import { Offer, OfferStatus } from '@/types';
import { 
  ArrowLeft, 
  Calendar, 
  DollarSign, 
  User, 
  FileText, 
  XCircle,
  Loader2,
  AlertCircle,
  FileSignature,
  MessageSquare,
  Store
} from 'lucide-react';

export default function BuyerOfferDetailPage() {
  const params = useParams();
  const router = useRouter();
  const offerId = params.id as string;

  const [offer, setOffer] = useState<Offer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadOffer();
  }, [offerId]);

  const loadOffer = async () => {
    try {
      setIsLoading(true);
      const response = await offersApi.getSent();
      const foundOffer = response.offers.find((o: Offer) => o.id === offerId);
      if (foundOffer) {
        setOffer(foundOffer);
      } else {
        setError('Teklif bulunamadı');
      }
    } catch (err: any) {
      setError(err.message || 'Teklif yüklenirken hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!confirm('Teklifi geri çekmek istediğinize emin misiniz?')) {
      return;
    }

    setIsProcessing(true);
    try {
      await offersApi.withdraw(offerId);
      await loadOffer();
    } catch (err: any) {
      setError(err.message || 'İşlem başarısız');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: currency,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusMessage = (status: OfferStatus) => {
    switch (status) {
      case OfferStatus.PENDING:
        return 'Teklifiniz satıcı tarafından inceleniyor.';
      case OfferStatus.ACCEPTED:
        return 'Tebrikler! Teklifiniz kabul edildi. Satıcı ile iletişime geçebilirsiniz.';
      case OfferStatus.REJECTED:
        return 'Teklifiniz maalesef reddedildi. Diğer ilanlarımızı inceleyebilirsiniz.';
      case OfferStatus.WITHDRAWN:
        return 'Bu teklifi siz geri çektiniz.';
      case OfferStatus.EXPIRED:
        return 'Teklif süresi doldu.';
      default:
        return '';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !offer) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Geri Dön
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error || 'Teklif bulunamadı'}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const showWithdrawButton = offer.status === OfferStatus.PENDING;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">Teklif Detayı</h1>
          <p className="text-muted-foreground">
            Yaptığınız teklifi görüntüleyin
          </p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>Teklif Bilgileri</CardTitle>
                  <CardDescription>
                    {offer.listing?.title}
                  </CardDescription>
                </div>
                <OfferStatusBadge status={offer.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Status Alert */}
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{getStatusMessage(offer.status)}</AlertDescription>
              </Alert>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <DollarSign className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Teklif Tutarı</p>
                    <p className="text-xl font-bold">
                      {formatAmount(offer.amount, offer.currency)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded-lg">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Teklif Tarihi</p>
                    <p className="font-medium">{formatDate(offer.createdAt)}</p>
                  </div>
                </div>
              </div>

              {offer.terms && (
                <>
                  <Separator />
                  <div>
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Şartlar ve Koşullar
                    </h4>
                    <p className="text-muted-foreground whitespace-pre-wrap">
                      {offer.terms}
                    </p>
                  </div>
                </>
              )}

              {showWithdrawButton && (
                <>
                  <Separator />
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleWithdraw}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <XCircle className="mr-2 h-4 w-4" />
                    )}
                    Teklifi Geri Çek
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* NDA Section - Placeholder */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSignature className="h-5 w-5" />
                Gizlilik Sözleşmesi (NDA)
              </CardTitle>
              <CardDescription>
                Gizlilik sözleşmesi durumu
              </CardDescription>
            </CardHeader>
            <CardContent>
              {offer.ndaSigned ? (
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <FileSignature className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium">NDA İmzalandı</p>
                    <p className="text-sm text-muted-foreground">
                      {offer.ndaSignedAt && formatDate(offer.ndaSignedAt)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <FileSignature className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">NDA Bekliyor</p>
                    <p className="text-sm text-muted-foreground">
                      İşletme detaylarını görüntülemek için NDA imzalamanız gerekiyor
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Message Thread - Placeholder */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Mesajlaşma
              </CardTitle>
              <CardDescription>
                Satıcı ile iletişime geçin
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Mesajlaşma özelliği yakında kullanıma sunulacak</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Listing Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Store className="h-4 w-4" />
                İlan Bilgisi
              </CardTitle>
            </CardHeader>
            <CardContent>
              {offer.listing ? (
                <div className="space-y-3">
                  <p className="font-medium">{offer.listing.title}</p>
                  <div className="text-sm space-y-1">
                    <p className="text-muted-foreground">
                      İstenen Fiyat:{' '}
                      <span className="font-medium text-foreground">
                        {formatAmount(offer.listing.askingPrice, 'USD')}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Teklifiniz:{' '}
                      <span className="font-medium text-primary">
                        {formatAmount(offer.amount, offer.currency)}
                      </span>
                    </p>
                    {offer.listing.askingPrice > 0 && (
                      <p className="text-muted-foreground">
                        Fark:{' '}
                        <span
                          className={`font-medium ${
                            offer.amount >= offer.listing.askingPrice
                              ? 'text-green-600'
                              : 'text-yellow-600'
                          }`}
                        >
                          {((offer.amount / offer.listing.askingPrice - 1) * 100).toFixed(1)}%
                        </span>
                      </p>
                    )}
                  </div>
                  <Link href={`/listings/${offer.listing.slug}`}>
                    <Button variant="outline" size="sm" className="w-full mt-2">
                      İlanı Görüntüle
                    </Button>
                  </Link>
                </div>
              ) : (
                <p className="text-muted-foreground">İlan bilgisi bulunamadı</p>
              )}
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sonraki Adımlar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {offer.status === OfferStatus.PENDING && (
                  <>
                    <div className="flex items-start gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-medium">
                        1
                      </div>
                      <p className="text-sm">Satıcı teklifinizi inceliyor</p>
                    </div>
                    <div className="flex items-start gap-2 opacity-50">
                      <div className="w-6 h-6 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-xs font-medium">
                        2
                      </div>
                      <p className="text-sm">Teklif kabul edildiğinde NDA imzalama</p>
                    </div>
                    <div className="flex items-start gap-2 opacity-50">
                      <div className="w-6 h-6 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-xs font-medium">
                        3
                      </div>
                      <p className="text-sm">İşletme detaylarına erişim</p>
                    </div>
                  </>
                )}

                {offer.status === OfferStatus.ACCEPTED && (
                  <>
                    <div className="flex items-start gap-2">
                      <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-medium">
                        ✓
                      </div>
                      <p className="text-sm">Teklif kabul edildi</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-medium">
                        2
                      </div>
                      <p className="text-sm font-medium">NDA imzalama</p>
                    </div>
                    <div className="flex items-start gap-2 opacity-50">
                      <div className="w-6 h-6 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-xs font-medium">
                        3
                      </div>
                      <p className="text-sm">İşletme detaylarına erişim</p>
                    </div>
                  </>
                )}

                {(offer.status === OfferStatus.REJECTED || 
                  offer.status === OfferStatus.WITHDRAWN || 
                  offer.status === OfferStatus.EXPIRED) && (
                  <>
                    <div className="flex items-start gap-2">
                      <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-medium">
                        ✗
                      </div>
                      <p className="text-sm">Bu teklif tamamlandı</p>
                    </div>
                    <Link href="/listings">
                      <Button variant="outline" size="sm" className="w-full mt-2">
                        Diğer İlanları Keşfet
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
