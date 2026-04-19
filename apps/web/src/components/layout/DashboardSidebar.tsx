'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  LayoutDashboard,
  Package,
  MessageSquare,
  Heart,
  User,
  Settings,
  LogOut,
  Users,
  FileText,
  Shield,
  Store,
  CreditCard,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

export function DashboardSidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  const role = user?.role;

  const getNavigationItems = (): NavItem[] => {
    if (role === 'ADMIN') {
      return [
        { label: 'Panel', href: '/dashboard/admin', icon: <LayoutDashboard className="h-4 w-4" /> },
        { label: 'Kullanıcılar', href: '/dashboard/admin/users', icon: <Users className="h-4 w-4" /> },
        { label: 'İlanlar', href: '/dashboard/admin/listings', icon: <Package className="h-4 w-4" /> },
        { label: 'KYC Başvuruları', href: '/dashboard/admin/kyc', icon: <Shield className="h-4 w-4" /> },
        { label: 'Raporlar', href: '/dashboard/admin/reports', icon: <FileText className="h-4 w-4" /> },
      ];
    }

    if (role === 'SELLER') {
      return [
        { label: 'Panel', href: '/dashboard/seller', icon: <LayoutDashboard className="h-4 w-4" /> },
        { label: 'İlanlarım', href: '/dashboard/seller/listings', icon: <Store className="h-4 w-4" /> },
        { label: 'Teklifler', href: '/dashboard/seller/offers', icon: <MessageSquare className="h-4 w-4" /> },
        { label: 'Ödemelerim', href: '/dashboard/seller/payments', icon: <CreditCard className="h-4 w-4" /> },
        { label: 'Kimlik Doğrulama', href: '/dashboard/kyc', icon: <Shield className="h-4 w-4" /> },
        { label: 'Profil', href: '/dashboard/seller/profile', icon: <User className="h-4 w-4" /> },
      ];
    }

    // BUYER
    return [
      { label: 'Panel', href: '/dashboard/buyer', icon: <LayoutDashboard className="h-4 w-4" /> },
      { label: 'Favorilerim', href: '/dashboard/buyer/favorites', icon: <Heart className="h-4 w-4" /> },
      { label: 'Tekliflerim', href: '/dashboard/buyer/offers', icon: <MessageSquare className="h-4 w-4" /> },
      { label: 'Kimlik Doğrulama', href: '/dashboard/kyc', icon: <Shield className="h-4 w-4" /> },
      { label: 'Profil', href: '/dashboard/buyer/profile', icon: <User className="h-4 w-4" /> },
    ];
  };

  const navItems = getNavigationItems();

  const handleLogout = () => {
    logout();
    window.location.href = '/';
  };

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-14 items-center border-b px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Store className="h-5 w-5" />
          <span>Antre</span>
        </Link>
      </div>

      {/* User Info */}
      <div className="border-b p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <User className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {role === 'ADMIN' ? 'Yönetici' : role === 'SELLER' ? 'Satıcı' : 'Alıcı'}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-auto p-2">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  {item.icon}
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <Separator className="my-4" />

        {/* Settings */}
        <ul className="space-y-1">
          <li>
            <Link
              href={role === 'SELLER' ? '/dashboard/seller/profile' : '/dashboard/buyer/profile'}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname.includes('/profile')
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Settings className="h-4 w-4" />
              Ayarlar
            </Link>
          </li>
        </ul>
      </nav>

      {/* Logout */}
      <div className="border-t p-2">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Çıkış Yap
        </Button>
      </div>
    </div>
  );
}
