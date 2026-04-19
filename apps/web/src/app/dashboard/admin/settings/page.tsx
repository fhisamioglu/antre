'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { 
  Settings, 
  DollarSign, 
  Mail, 
  Bell, 
  Shield,
  Save,
  AlertTriangle,
  CheckCircle,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';

// Mock settings - in production these would come from an API
interface PlatformSettings {
  listingFee: number;
  successFeePercentage: number;
  minListingPrice: number;
  maxListingPrice: number;
  kycRequired: boolean;
  autoApproveListings: boolean;
  maintenanceMode: boolean;
}

interface NotificationSettings {
  emailNewListing: boolean;
  emailNewOffer: boolean;
  emailPaymentReceived: boolean;
  emailKycUpdate: boolean;
  adminNewUser: boolean;
  adminNewListing: boolean;
  adminPaymentAlert: boolean;
}

type TabType = 'platform' | 'fees' | 'notifications';

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('platform');
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
    listingFee: 500,
    successFeePercentage: 5,
    minListingPrice: 10000,
    maxListingPrice: 100000000,
    kycRequired: true,
    autoApproveListings: false,
    maintenanceMode: false,
  });

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    emailNewListing: true,
    emailNewOffer: true,
    emailPaymentReceived: true,
    emailKycUpdate: true,
    adminNewUser: true,
    adminNewListing: true,
    adminPaymentAlert: true,
  });

  const handleSave = async () => {
    setSaving(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const tabs = [
    { id: 'platform' as TabType, label: 'Platform', icon: Settings },
    { id: 'fees' as TabType, label: 'Ücretler', icon: DollarSign },
    { id: 'notifications' as TabType, label: 'Bildirimler', icon: Bell },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Platform Ayarları</h1>
          <p className="text-muted-foreground">
            Platform yapılandırması ve genel ayarlar
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="mr-2 h-4 w-4" />
          {saving ? 'Kaydediliyor...' : 'Kaydet'}
        </Button>
      </div>

      {/* Success Message */}
      {showSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
          <CheckCircle className="h-5 w-5 text-green-600" />
          <p className="text-green-800">Ayarlar başarıyla kaydedildi!</p>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b">
        <nav className="flex space-x-8" aria-label="Tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm
                  ${activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted'
                  }
                `}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Platform Settings */}
      {activeTab === 'platform' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Genel Ayarlar</CardTitle>
              <CardDescription>
                Platformun temel davranış ayarları
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between space-y-0">
                <div className="space-y-0.5">
                  <Label>KYC Zorunluluğu</Label>
                  <p className="text-sm text-muted-foreground">
                    Kullanıcıların ilan yayınlamadan önce KYC doğrulaması tamamlaması gerekir
                  </p>
                </div>
                <button
                  onClick={() => setPlatformSettings(prev => ({ ...prev, kycRequired: !prev.kycRequired }))}
                  className={`
                    relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                    ${platformSettings.kycRequired ? 'bg-primary' : 'bg-muted'}
                  `}
                >
                  <span
                    className={`
                      inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                      ${platformSettings.kycRequired ? 'translate-x-6' : 'translate-x-1'}
                    `}
                  />
                </button>
              </div>
              <Separator />
              <div className="flex items-center justify-between space-y-0">
                <div className="space-y-0.5">
                  <Label>Otomatik İlan Onayı</Label>
                  <p className="text-sm text-muted-foreground">
                    İlanlar otomatik olarak onaylanır (önerilmez)
                  </p>
                </div>
                <button
                  onClick={() => setPlatformSettings(prev => ({ ...prev, autoApproveListings: !prev.autoApproveListings }))}
                  className={`
                    relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                    ${platformSettings.autoApproveListings ? 'bg-primary' : 'bg-muted'}
                  `}
                >
                  <span
                    className={`
                      inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                      ${platformSettings.autoApproveListings ? 'translate-x-6' : 'translate-x-1'}
                    `}
                  />
                </button>
              </div>
              <Separator />
              <div className="flex items-center justify-between space-y-0">
                <div className="space-y-0.5">
                  <Label className="text-red-600 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Bakım Modu
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Platformu bakım moduna alır (sadece admin erişimi)
                  </p>
                </div>
                <button
                  onClick={() => setPlatformSettings(prev => ({ ...prev, maintenanceMode: !prev.maintenanceMode }))}
                  className={`
                    relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                    ${platformSettings.maintenanceMode ? 'bg-red-500' : 'bg-muted'}
                  `}
                >
                  <span
                    className={`
                      inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                      ${platformSettings.maintenanceMode ? 'translate-x-6' : 'translate-x-1'}
                    `}
                  />
                </button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Fiyat Aralıkları</CardTitle>
              <CardDescription>
                İlan için izin verilen fiyat aralıkları
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="minPrice">Minimum İlan Fiyatı</Label>
                  <Input
                    id="minPrice"
                    type="number"
                    value={platformSettings.minListingPrice}
                    onChange={(e) =>
                      setPlatformSettings(prev => ({ ...prev, minListingPrice: parseInt(e.target.value) || 0 }))
                    }
                  />
                  <p className="text-sm text-muted-foreground">
                    {formatCurrency(platformSettings.minListingPrice)}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxPrice">Maksimum İlan Fiyatı</Label>
                  <Input
                    id="maxPrice"
                    type="number"
                    value={platformSettings.maxListingPrice}
                    onChange={(e) =>
                      setPlatformSettings(prev => ({ ...prev, maxListingPrice: parseInt(e.target.value) || 0 }))
                    }
                  />
                  <p className="text-sm text-muted-foreground">
                    {formatCurrency(platformSettings.maxListingPrice)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Fees Settings */}
      {activeTab === 'fees' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Ücret Yapısı</CardTitle>
              <CardDescription>
                Platform ücretleri ve komisyon oranları
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="listingFee">İlan Ücreti (₺)</Label>
                  <Input
                    id="listingFee"
                    type="number"
                    value={platformSettings.listingFee}
                    onChange={(e) =>
                      setPlatformSettings(prev => ({ ...prev, listingFee: parseInt(e.target.value) || 0 }))
                    }
                  />
                  <p className="text-sm text-muted-foreground">
                    Her ilan için alınan sabit ücret
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="successFee">Başarı Ücreti (%)</Label>
                  <Input
                    id="successFee"
                    type="number"
                    min="0"
                    max="100"
                    value={platformSettings.successFeePercentage}
                    onChange={(e) =>
                      setPlatformSettings(prev => ({ ...prev, successFeePercentage: parseInt(e.target.value) || 0 }))
                    }
                  />
                  <p className="text-sm text-muted-foreground">
                    Başarılı satış sonrası alınan komisyon oranı
                  </p>
                </div>
              </div>

              <Separator />

              <div className="bg-muted p-4 rounded-lg">
                <h4 className="font-medium mb-2">Ücret Özeti</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex justify-between">
                    <span>İlan Yayınlama:</span>
                    <span className="font-medium">{formatCurrency(platformSettings.listingFee)}</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Başarı Komisyonu:</span>
                    <span className="font-medium">%{platformSettings.successFeePercentage}</span>
                  </li>
                  <li className="flex justify-between border-t pt-2 mt-2">
                    <span>Örnek: 1.000.000 ₺ satış</span>
                    <span className="font-medium">
                      {formatCurrency(1000000 * platformSettings.successFeePercentage / 100)} komisyon
                    </span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Notifications Settings */}
      {activeTab === 'notifications' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Kullanıcı Bildirimleri</CardTitle>
              <CardDescription>
                Kullanıcılara gönderilen e-posta bildirimleri
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { key: 'emailNewListing', label: 'Yeni İlan', desc: 'İlan yayınlandığında satıcıya e-posta gönder' },
                { key: 'emailNewOffer', label: 'Yeni Teklif', desc: 'Yeni teklif alındığında satıcıya e-posta gönder' },
                { key: 'emailPaymentReceived', label: 'Ödeme Bildirimi', desc: 'Ödeme alındığında kullanıcıya e-posta gönder' },
                { key: 'emailKycUpdate', label: 'KYC Güncellemesi', desc: 'KYC durumu değiştiğinde kullanıcıya e-posta gönder' },
              ].map((item, index, arr) => (
                <div key={item.key}>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>{item.label}</Label>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                    <button
                      onClick={() => setNotificationSettings(prev => ({ 
                        ...prev, 
                        [item.key]: !prev[item.key as keyof NotificationSettings] 
                      }))}
                      className={`
                        relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                        ${notificationSettings[item.key as keyof NotificationSettings] ? 'bg-primary' : 'bg-muted'}
                      `}
                    >
                      <span
                        className={`
                          inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                          ${notificationSettings[item.key as keyof NotificationSettings] ? 'translate-x-6' : 'translate-x-1'}
                        `}
                      />
                    </button>
                  </div>
                  {index < arr.length - 1 && <Separator className="mt-4" />}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Admin Bildirimleri</CardTitle>
              <CardDescription>
                Yöneticilere gönderilen bildirimler
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { key: 'adminNewUser', label: 'Yeni Kullanıcı', desc: 'Yeni kullanıcı kaydı olduğunda bildirim gönder' },
                { key: 'adminNewListing', label: 'Yeni İlan', desc: 'Yeni ilan eklendiğinde bildirim gönder' },
                { key: 'adminPaymentAlert', label: 'Ödeme Uyarısı', desc: 'Ödeme alındığında bildirim gönder' },
              ].map((item, index, arr) => (
                <div key={item.key}>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>{item.label}</Label>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                    <button
                      onClick={() => setNotificationSettings(prev => ({ 
                        ...prev, 
                        [item.key]: !prev[item.key as keyof NotificationSettings] 
                      }))}
                      className={`
                        relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                        ${notificationSettings[item.key as keyof NotificationSettings] ? 'bg-primary' : 'bg-muted'}
                      `}
                    >
                      <span
                        className={`
                          inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                          ${notificationSettings[item.key as keyof NotificationSettings] ? 'translate-x-6' : 'translate-x-1'}
                        `}
                      />
                    </button>
                  </div>
                  {index < arr.length - 1 && <Separator className="mt-4" />}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                E-posta Şablonları (Placeholder)
              </CardTitle>
              <CardDescription>
                E-posta şablonları için gelişmiş ayarlar yakında eklenecek
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted p-8 rounded-lg text-center">
                <Mail className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h4 className="font-medium mb-2">E-posta Şablonları</h4>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Özel e-posta şablonları oluşturma ve düzenleme özelliği yakında kullanıma sunulacaktır.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
