'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { DashboardSidebar } from '@/components/layout/DashboardSidebar';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/auth/login?redirect=' + encodeURIComponent(pathname));
    }
  }, [isLoading, isAuthenticated, router, pathname]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // Redirect to correct dashboard based on role if on root dashboard
  if (pathname === '/dashboard') {
    if (user?.role === 'ADMIN') {
      router.push('/dashboard/admin');
    } else if (user?.role === 'SELLER') {
      router.push('/dashboard/seller');
    } else {
      router.push('/dashboard/buyer');
    }
    return null;
  }

  // Check role access
  const userRole = user?.role?.toLowerCase();
  const isAdminRoute = pathname.startsWith('/dashboard/admin');
  const isSellerRoute = pathname.startsWith('/dashboard/seller');
  const isBuyerRoute = pathname.startsWith('/dashboard/buyer');

  if (isAdminRoute && user?.role !== 'ADMIN') {
    router.push('/dashboard');
    return null;
  }

  if (isSellerRoute && user?.role !== 'SELLER' && user?.role !== 'ADMIN') {
    router.push('/dashboard');
    return null;
  }

  if (isBuyerRoute && user?.role !== 'BUYER' && user?.role !== 'ADMIN') {
    router.push('/dashboard');
    return null;
  }

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 border-r bg-card">
        <DashboardSidebar />
      </aside>

      {/* Mobile Sidebar */}
      <Sheet>
        <SheetTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden fixed top-4 left-4 z-40"
            >
              <Menu className="h-5 w-5" />
              <span className="sr-only">Menüyü Aç</span>
            </Button>
          }
        />
        <SheetContent side="left" className="w-64 p-0">
          <DashboardSidebar />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <main className={cn(
        "flex-1 overflow-y-auto bg-background",
        "lg:ml-0 ml-0"
      )}>
        {/* Header with notification bell */}
        <header className="sticky top-0 z-30 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
          <div className="container mx-auto px-4 lg:px-8 h-14 flex items-center justify-between">
            <div className="lg:hidden">
              {/* Space for mobile menu button */}
            </div>
            <div className="flex-1" />
            <div className="flex items-center gap-2">
              <NotificationBell />
            </div>
          </div>
        </header>
        <div className="container mx-auto p-4 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
