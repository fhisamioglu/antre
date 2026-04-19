import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight, TrendingUp, Shield, Zap } from 'lucide-react';

export function Hero() {
  return (
    <section className="relative overflow-hidden py-20 lg:py-32">
      <div className="container">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl lg:text-6xl font-bold tracking-tight">
                Şirketinizi Değerinde{' '}
                <span className="text-primary">Satın veya Satın</span>
              </h1>
              <p className="text-lg lg:text-xl text-muted-foreground max-w-lg">
                Türkiye'nin ilk startup ve SME pazarı. Doğrulanmış alıcılar, 
                şeffaf değerleme ve güvenli işlem süreciyle tanışın.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/listings">
                <Button size="lg" className="w-full sm:w-auto">
                  Pazar yeri
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/auth/register">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Şirket Sat
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-8 pt-8 border-t">
              <div>
                <div className="text-2xl lg:text-3xl font-bold">₺500M+</div>
                <div className="text-sm text-muted-foreground">İşlem Hacmi</div>
              </div>
              <div>
                <div className="text-2xl lg:text-3xl font-bold">500+</div>
                <div className="text-sm text-muted-foreground">Şirket</div>
              </div>
              <div>
                <div className="text-2xl lg:text-3xl font-bold">1000+</div>
                <div className="text-sm text-muted-foreground">Aktif Alıcı</div>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="grid gap-6">
            <div className="flex items-start space-x-4 p-6 rounded-xl bg-muted/50">
              <div className="p-3 rounded-lg bg-primary/10">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">KYC Doğrulama</h3>
                <p className="text-sm text-muted-foreground">
                  Tüm kullanıcılar kimlik doğrulamasından geçer, güvenli işlem ortamı
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4 p-6 rounded-xl bg-muted/50">
              <div className="p-3 rounded-lg bg-primary/10">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">AI Destekli Değerleme</h3>
                <p className="text-sm text-muted-foreground">
                  Sektör çarpanları ve finansal metriklerle gerçekçi değerleme
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4 p-6 rounded-xl bg-muted/50">
              <div className="p-3 rounded-lg bg-primary/10">
                <Zap className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Hızlı Süreç</h3>
                <p className="text-sm text-muted-foreground">
                  Ortalama 45 günde işlem tamamlama, şeffaf iletişim
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}