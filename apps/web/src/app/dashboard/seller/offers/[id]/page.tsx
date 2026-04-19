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
  CheckCircle, 
  XCircle,
  Loader2,
  AlertCircle,
  FileSignature,
  MessageSquare
} from 'lucide-react';

export default function SellerOfferDetailPage() {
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
      // Note: This endpoint needs to be implemented in the backend
      // For now, we'll fetch from received offers and find the match
      const response = await offersApi.getReceived();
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

  const handleAccept = async () => {
    setIsProcessing(true);
    try {
      await offersApi.respond(offerId, 'ACCEPTED');
      await loadOffer();
    } catch (err: any) {
      setError(err.message || 'İşlem başarısız');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    setIsProcessing(true);
    try {
      await offersApi.respond(offerId, 'REJECTED');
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

  const showActions = offer.status === OfferStatus.PENDING;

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
            Alıcıdan gelen teklifi inceleyin ve yönetin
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
                    {offer.buyer?.firstName} {offer.buyer?.lastName} tarafından gönderildi
                  </CardDescription>
                </div>
                <OfferStatusBadge status={offer.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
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

              {showActions && (
                <>
                  <Separator />
                  <div className="flex gap-3">
                    <Button
                      className="flex-1"
                      onClick={handleAccept}
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle className="mr-2 h-4 w-4" />
                      )}
                      Teklifi Kabul Et
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={handleReject}
                      disabled={isProcessing}
                    >
                      <XCircle className="mr-2 h-4 w-4" />
                      Reddet
                    </Button>
                  </div>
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
                Alıcı gizlilik sözleşmesini imzaladı
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <div>
                  <p className="font-medium">NDA İmzalandı</p>
                  <p className="text-sm text-muted-foreground">
                    Alıcı gizlilik sözleşmesini {formatDate(offer.createdAt)} tarihinde imzaladı
                  </p>
                </div>
              </div>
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
                Alıcı ile iletişime geçin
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
              <CardTitle className="text-base">İlan Bilgisi</CardTitle>
            </CardHeader>
            <CardContent>
              {offer.listing ? (
                <div className="space-y-3">
                  <p className="font-medium">{offer.listing.title}</p>
                  <p className="text-sm text-muted-foreground">
                    İstenen Fiyat: {formatAmount(offer.listing.askingPrice, 'USD')}
                  </p>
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

          {/* Buyer Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Alıcı Bilgisi</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {offer.buyer?.firstName} {offer.buyer?.lastName}
                  </span>
                </div>
                <Badge variant={offer.buyer?.kycStatus === 'APPROVED' ? 'default' : 'secondary'}>
                  KYC: {offer.buyer?.kycStatus === 'APPROVED' ? 'Onaylı' : 'Bekliyor'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
