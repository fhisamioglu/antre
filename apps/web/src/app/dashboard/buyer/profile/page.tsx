'use client';

import { ProfileForm } from '@/components/forms/ProfileForm';
import { PasswordChangeForm } from '@/components/forms/PasswordChangeForm';
import { AvatarUpload } from '@/components/forms/AvatarUpload';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { Separator } from '@/components/ui/separator';
import { Shield, User, Heart, MessageSquare } from 'lucide-react';

export default function BuyerProfilePage() {
  const { user } = useAuth();

  const handleAvatarUpload = async (file: File) => {
    // Placeholder for avatar upload functionality
    console.log('Avatar upload:', file);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profil Yönetimi</h1>
        <p className="text-muted-foreground">
          Profil bilgilerinizi ve hesap ayarlarınızı yönetin.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Left Sidebar - Avatar & Quick Info */}
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center">
                <AvatarUpload
                  onUpload={handleAvatarUpload}
                  size="lg"
                />
                <div className="mt-4 text-center">
                  <h3 className="font-semibold">
                    {user?.firstName} {user?.lastName}
                  </h3>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                  <div className="mt-2">
                    <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                      Alıcı
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Account Status */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Hesap Durumu
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">KYC Durumu</span>
                <span
                  className={`font-medium ${
                    user?.kycStatus === 'APPROVED'
                      ? 'text-green-600'
                      : user?.kycStatus === 'PENDING' || user?.kycStatus === 'IN_REVIEW'
                      ? 'text-yellow-600'
                      : 'text-red-600'
                  }`}
                >
                  {user?.kycStatus === 'APPROVED'
                    ? 'Onaylı'
                    : user?.kycStatus === 'PENDING' || user?.kycStatus === 'IN_REVIEW'
                    ? 'İnceleniyor'
                    : 'Başlamadı'}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Hesap Durumu</span>
                <span className="font-medium text-green-600">Aktif</span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">
                Hızlı Erişim
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <a 
                href="/dashboard/buyer/favorites" 
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent transition-colors text-sm"
              >
                <Heart className="h-4 w-4 text-muted-foreground" />
                Favorilerim
              </a>
              <a 
                href="/dashboard/buyer/offers" 
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-accent transition-colors text-sm"
              >
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                Tekliflerim
              </a>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          {/* Profile Form */}
          <ProfileForm />

          {/* Password Change */}
          <PasswordChangeForm />
        </div>
      </div>
    </div>
  );
}
