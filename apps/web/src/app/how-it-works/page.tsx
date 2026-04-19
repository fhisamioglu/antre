import { Metadata } from 'next';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  UserPlus, 
  FileSearch, 
  FileCheck, 
  HandshakeIcon,
  Shield,
  TrendingUp,
  Users,
  ArrowRight,
  CheckCircle,
  Building2,
  DollarSign,
  MessageSquare
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Nasıl Çalışır? | Antre',
  description: 'Antre\'de şirket alım satımı nasıl yapılır? Adım adım rehber ve süreç açıklamaları.',
};

const steps = [
  {
    icon: UserPlus,
    title: 'Kaydol ve Doğrulan',
    description: 'Hesap oluşturun, KYC sürecini tamamlayın ve platforma erişim kazanın.',
    details: [
      'E-posta ve telefon doğrulaması',
      'Kimlik belgesi yükleme',
      'Adres doğrulaması',
      'Şirket belgeleri (satıcılar için)',
    ],
    color: 'bg-blue-500',
  },
  {
    icon: FileSearch,
    title: 'Keşfet ve İncele',
    description: 'Detaylı listingleri inceleyin, değerleme araçlarını kullanın.',
    details: [
      'Gelişmiş filtreleme ve arama',
      'Detaylı şirket analizleri',
      'AI destekli değerleme',
      'Sektör karşılaştırmaları',
    ],
    color: 'bg-green-500',
  },
  {
    icon: FileCheck,
    title: 'Teklif Ver veya Al',
    description: 'İlgilendiğiniz şirketlere teklif verin veya alınan teklifleri değerlendirin.',
    details: [
      'Güvenli teklif sistemi',
      'Pazarlık araçları',
      'Belge paylaşımı (NDA ile)',
      'Uzman danışmanlık',
    ],
    color: 'bg-purple-500',
  },
  {
    icon: HandshakeIcon,
    title: 'Güvenli İşlem',
    description: 'Escrow ve hukuki destek ile güvenli şekilde işlemi tamamlayın.',
    details: [
      'Escrow ödeme sistemi',
      'Hukuki danışmanlık',
      'Sözleşme şablonları',
      'Devlet işlemleri desteği',
    ],
    color: 'bg-orange-500',
  },
];

const sellerSteps = [
  {
    icon: Building2,
    title: 'İlan Oluştur',
    description: 'Şirket bilgilerinizi girin, AI destekli değerleme alın ve ilanınızı yayınlayın.',
  },
  {
    icon: TrendingUp,
    title: 'Teklifleri İncele',
    description: 'Gelen teklifleri değerlendirin, alıcılarla görüşün ve en uygun teklifi seçin.',
  },
  {
    icon: FileCheck,
    title: 'Satışı Tamamla',
    description: 'Hukuki süreçleri tamamlayın, ödemeyi alın ve şirket devrini gerçekleştirin.',
  },
];

const buyerSteps = [
  {
    icon: FileSearch,
    title: 'Şirket Ara',
    description: 'Filtreleme araçlarıyla size uygun şirketleri bulun ve detaylı inceleyin.',
  },
  {
    icon: MessageSquare,
    title: 'Teklif Ver',
    description: 'İlgilendiğiniz şirketlere teklif verin, NDA imzalayın ve belgeleri inceleyin.',
  },
  {
    icon: HandshakeIcon,
    title: 'Satın Al',
    description: 'Due diligence sürecini tamamlayın, ödemeyi yapın ve şirketi devralın.',
  },
];

const features = [
  {
    icon: Shield,
    title: 'KYC Doğrulama',
    description: 'Tüm kullanıcılarımız kimlik doğrulamasından geçer, güvenli bir ortam sağlanır.',
  },
  {
    icon: TrendingUp,
    title: 'AI Değerleme',
    description: 'Yapay zeka destekli değerleme ile şirketinizin gerçek değerini öğrenin.',
  },
  {
    icon: Users,
    title: 'Uzman Desteği',
    description: 'M&A uzmanları ve hukuki danışmanlık desteği süreciniz boyunca yanınızda.',
  },
  {
    icon: DollarSign,
    title: 'Güvenli Ödeme',
    description: 'Stripe altyapısı ile güvenli ödeme ve escrow sistemi.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative bg-muted/30 py-20 md:py-32 overflow-hidden">
        <div className="container max-w-6xl relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
              Nasıl Çalışır?
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8">
              Antre'de şirket alım satımı dört basit adımda gerçekleşir. 
              Güvenli, şeffaf ve verimli bir süreç sizi bekliyor.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/auth/register"
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-8"
              >
                Hemen Başla
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
              <a
                href="/listings"
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-11 px-8"
              >
                İlanları İncele
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Steps */}
      <section className="py-20">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">4 Adımda Başarı</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              İster şirket satın, ister şirket satın alın; süreç her zaman aynı şeffaflık ve güvenle işler.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={index} className="relative">
                  <Card className="h-full border-t-4" style={{ borderTopColor: step.color.replace('bg-', '').replace('500', '') }}>
                    <CardContent className="p-6">
                      <div className={`h-14 w-14 rounded-xl ${step.color} flex items-center justify-center mb-4`}>
                        <Icon className="h-7 w-7 text-white" />
                      </div>
                      <div className="text-sm font-medium text-muted-foreground mb-2">
                        Adım {index + 1}
                      </div>
                      <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
                      <p className="text-muted-foreground mb-4">{step.description}</p>
                      <ul className="space-y-2">
                        {step.details.map((detail, dIndex) => (
                          <li key={dIndex} className="flex items-start gap-2 text-sm">
                            <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                  
                  {/* Connector */}
                  {index < steps.length - 1 && (
                    <div className="hidden lg:block absolute top-1/2 -right-4 transform -translate-y-1/2 z-10">
                      <ArrowRight className="h-6 w-6 text-muted-foreground/30" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Seller/Buyer Specific Steps */}
      <section className="py-20 bg-muted/30">
        <div className="container max-w-6xl">
          <div className="grid md:grid-cols-2 gap-12">
            {/* For Sellers */}
            <div>
              <div className="flex items-center gap-3 mb-8">
                <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Building2 className="h-5 w-5 text-blue-600" />
                </div>
                <h2 className="text-2xl font-bold">Satıcılar İçin</h2>
              </div>
              
              <div className="space-y-4">
                {sellerSteps.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <Card key={index}>
                      <CardContent className="p-4 flex gap-4">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold mb-1">{step.title}</h3>
                          <p className="text-sm text-muted-foreground">{step.description}</p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              
              <div className="mt-6">
                <a
                  href="/dashboard/seller/listings/new"
                  className="inline-flex items-center text-primary hover:underline font-medium"
                >
                  İlan Ver
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </div>
            </div>

            {/* For Buyers */}
            <div>
              <div className="flex items-center gap-3 mb-8">
                <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <FileSearch className="h-5 w-5 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold">Alıcılar İçin</h2>
              </div>
              
              <div className="space-y-4">
                {buyerSteps.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <Card key={index}>
                      <CardContent className="p-4 flex gap-4">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold mb-1">{step.title}</h3>
                          <p className="text-sm text-muted-foreground">{step.description}</p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              
              <div className="mt-6">
                <a
                  href="/listings"
                  className="inline-flex items-center text-primary hover:underline font-medium"
                >
                  İlanları Keşfet
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Neden Antre?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Platformumuzun sunduğu avantajlarla şirket alım satım süreçlerinizi kolaylaştırın.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="text-center">
                  <CardContent className="p-6">
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <Icon className="h-7 w-7 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container max-w-4xl text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Hemen Başlayın
          </h2>
          <p className="text-primary-foreground/80 text-lg mb-8 max-w-2xl mx-auto">
            Türkiye'nin ilk startup ve SME pazarında yerinizi alın. 
            Şirketinizi değerinde satın veya büyümek için doğru şirketi bulun.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/auth/register"
              className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-white text-primary hover:bg-white/90 h-11 px-8"
            >
              Ücretsiz Kaydol
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
            <a
              href="/faq"
              className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-white bg-transparent hover:bg-white/10 h-11 px-8"
            >
              Daha Fazla Bilgi
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
