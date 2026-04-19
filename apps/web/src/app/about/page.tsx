import { Metadata } from 'next';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Target, 
  Eye, 
  Users, 
  Shield, 
  TrendingUp, 
  Heart,
  ArrowRight,
  Building2,
  Globe
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Hakkımızda | Antre',
  description: 'Türkiye\'nin ilk startup ve SME pazarı Antre\'yi tanıyın. Misyonumuz, vizyonumuz ve ekibimiz hakkında bilgi edinin.',
  openGraph: {
    title: 'Hakkımızda | Antre',
    description: 'Türkiye\'nin ilk startup ve SME pazarı Antre\'yi tanıyın.',
  },
};

const values = [
  {
    icon: Shield,
    title: 'Güvenilirlik',
    description: 'Şeffaf süreçler, KYC doğrulama ve güvenli ödeme altyapısı ile tam güvenilirlik.',
  },
  {
    icon: TrendingUp,
    title: 'Veri Odaklılık',
    description: 'AI destekli değerleme ve sektör analizleriyle veriye dayalı kararlar.',
  },
  {
    icon: Users,
    title: 'Topluluk',
    description: 'Girişimcilik ekosistemini büyüten, birbirini destekleyen bir topluluk.',
  },
  {
    icon: Heart,
    title: 'Müşteri Odaklılık',
    description: 'Kullanıcılarımızın başarısı bizim başarımızdır. 7/24 destek hattı.',
  },
];

const stats = [
  { value: '500+', label: 'Aktif İlan' },
  { value: '10M+', label: '₺ İşlem Hacmi' },
  { value: '1000+', label: 'Mutlu Müşteri' },
  { value: '50+', label: 'Tamamlanan Satış' },
];

const team = [
  {
    name: 'Ahmet Yılmaz',
    role: 'Kurucu & CEO',
    bio: '10+ yıl girişimcilik ve girişim sermayesi deneyimi. Önceki girişiminde başarılı exit.',
  },
  {
    name: 'Ayşe Kaya',
    role: 'CTO',
    bio: 'Yapay zeka ve fintech alanında uzman. Önceki şirketinde 50+ kişilik teknik ekibi yönetti.',
  },
  {
    name: 'Mehmet Demir',
    role: 'Head of Operations',
    bio: 'Operasyonel mükemmellik ve süreç optimizasyonu konusunda 15 yıllık deneyim.',
  },
  {
    name: 'Zeynep Şahin',
    role: 'Legal Counsel',
    bio: 'Kurumsal hukuk ve M&A alanında uzman avukat. Çok sayıda başarılı satış işlemine imza attı.',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative bg-muted/30 py-20 md:py-32 overflow-hidden">
        <div className="container max-w-6xl relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Building2 className="h-4 w-4" />
              Türkiye'nin İlk Startup & SME Pazarı
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
              Şirket Alım Satımının
              <span className="text-primary"> Geleceği</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8">
              Antre olarak, Türkiye'nin girişimcilik ekosistemini büyütmeyi ve 
              şirket alım satım süreçlerini dijitalleştirmeyi hedefliyoruz.
            </p>
          </div>
        </div>
        
        {/* Background decoration */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent" />
      </section>

      {/* Stats Section */}
      <section className="py-12 border-b">
        <div className="container max-w-6xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-20">
        <div className="container max-w-6xl">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
                <Target className="h-4 w-4" />
                Misyonumuz
              </div>
              <h2 className="text-3xl font-bold mb-4">
                Girişimciliği Demokratikleştirmek
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                Antre olarak misyonumuz, Türkiye'de şirket alım satım süreçlerini 
                şeffaf, güvenli ve erişilebilir kılmaktır. Startup ve KOBİ'lerin 
                değerini doğru bir şekilde belirlemelerine, doğru alıcılarla 
                buluşmalarına ve başarılı işlemler gerçekleştirmelerine yardımcı oluyoruz.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Teknolojinin gücünü kullanarak, geleneksel M&A süreçlerinin 
                karmaşıklığını ortadan kaldırıyor, girişimcilik ekosisteminin 
                büyümesine katkıda bulunuyoruz.
              </p>
            </div>
            
            <div>
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
                <Eye className="h-4 w-4" />
                Vizyonumuz
              </div>
              <h2 className="text-3xl font-bold mb-4">
                Bölgenin Lider Pazarı Olmak
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                2027 yılına kadar Türkiye'nin ve bölgenin en büyük startup ve SME 
                pazarı olmayı hedefliyoruz. Yapay zeka destekli değerleme araçlarımız 
                ve veri analitiği yeteneklerimizle sektörün öncüsü konumuna gelmeyi amaçlıyoruz.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Vizyonumuz, girişimcilik ekosisteminin tam potansiyelini ortaya 
                çıkarmak ve Türkiye'den çıkan global başarı hikayelerinin sayısını artırmaktır.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 bg-muted/30">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Değerlerimiz</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Her kararımızda ve eylemimizde bizi yönlendiren temel ilkeler
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => {
              const Icon = value.icon;
              return (
                <Card key={index} className="bg-background">
                  <CardContent className="p-6">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">{value.title}</h3>
                    <p className="text-sm text-muted-foreground">{value.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Ekibimiz</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Girişimcilik, teknoloji ve finans alanlarında uzman, tutkulu bir ekip
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {team.map((member, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Users className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg text-center">{member.name}</h3>
                  <p className="text-primary text-sm text-center mb-3">{member.role}</p>
                  <p className="text-sm text-muted-foreground text-center">{member.bio}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container max-w-4xl text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Antre Ailesine Katılın
          </h2>
          <p className="text-primary-foreground/80 text-lg mb-8 max-w-2xl mx-auto">
            Şirketinizi değerinde satın veya büyümek için doğru şirketi bulun. 
            Binlerce girişimcinin güvendiği platforma siz de katılın.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/auth/register"
              className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-white text-primary hover:bg-white/90 h-11 px-8"
            >
              Hemen Başlayın
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
            <a
              href="/contact"
              className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-white bg-transparent hover:bg-white/10 h-11 px-8"
            >
              Bizimle İletişime Geçin
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
