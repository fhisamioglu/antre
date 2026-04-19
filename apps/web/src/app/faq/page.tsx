import { Metadata } from 'next';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { HelpCircle, MessageCircle, Shield, DollarSign, FileCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'SSS - Sıkça Sorulan Sorular | Antre',
  description: 'Antre platformu hakkında sıkça sorulan sorular ve cevapları. Şirket satın alma, satma, KYC doğrulama, ücretler ve daha fazlası.',
};

const faqCategories = [
  {
    icon: HelpCircle,
    title: 'Genel Sorular',
    questions: [
      {
        q: 'Antre nedir?',
        a: 'Antre, Türkiye\'nin ilk startup ve SME (KOBİ) pazarıdır. Şirketlerinizi değerinde satmanıza veya büyümek için doğru şirketleri bulmanıza yardımcı olur. Platformumuz KYC doğrulama, AI destekli değerleme ve güvenli işlem süreçleri sunar.',
      },
      {
        q: 'Kimler Antre\'yi kullanabilir?',
        a: 'Antre, startup ve KOBİ sahipleri, yatırımcılar, girişimciler ve şirket satın almak isteyen herkes için uygundur. Platformu kullanmak için 18 yaşını doldurmuş olmanız ve KYC doğrulamasını tamamlamanız gerekir.',
      },
      {
        q: 'Antre güvenli mi?',
        a: 'Evet, Antre çok katmanlı güvenlik önlemleriyle korunmaktadır. Tüm kullanıcılarımız KYC (Müşterini Tanı) doğrulamasından geçer, iletişimler şifrelenir ve ödemeler Stripe güvencesiyle yapılır. Ayrıca hukuki süreçlerde uzman desteği sağlıyoruz.',
      },
    ],
  },
  {
    icon: FileCheck,
    title: 'Şirket Satma',
    questions: [
      {
        q: 'Şirketimi nasıl satabilirim?',
        a: 'Şirket satışı için önce hesap oluşturup KYC doğrulamanızı tamamlamanız gerekir. Ardından "İlan Ver" bölümünden şirket bilgilerinizi girin, değerleme raporu alın ve ilanınızı yayınlayın. İlanınız onaylandıktan sonra potansiyel alıcılarla iletişime geçebilirsiniz.',
      },
      {
        q: 'İlan vermek ücretli mi?',
        a: 'Evet, her ilan için küçük bir yayınlama ücreti alınmaktadır. Bu ücret platformun sürdürülebilirliği ve kaliteli hizmet sunabilmesi için gereklidir. Güncel ücret bilgisi için ücretler sayfamızı ziyaret edebilirsiniz.',
      },
      {
        q: 'Şirket değerlemesi nasıl yapılır?',
        a: 'Antre, sektör bazlı çoklu değerleme yöntemleri kullanır. Gelir çarpanı, EBITDA çarpanı, varlık bazlı değerleme gibi yöntemlerle şirketinizin piyasa değerini hesaplarız. AI destekli algoritmamız sektör verilerini analiz ederek en doğru değerlemeyi sunar.',
      },
      {
        q: 'İlanım ne kadar sürede yayınlanır?',
        a: 'İlanınızı gönderdikten sonra genellikle 24-48 saat içinde inceleme tamamlanır. KYC doğrulaması tamamlanmış ve bilgileri eksiksiz ilanlar öncelikli olarak değerlendirilir. Onaylandıktan hemen sonra ilanınız yayına alınır.',
      },
    ],
  },
  {
    icon: DollarSign,
    title: 'Şirket Satın Alma',
    questions: [
      {
        q: 'Şirket satın almak için ne yapmalıyım?',
        a: 'Satın alma süreci için hesap oluşturun ve KYC doğrulamanızı tamamlayın. Ardından ilanları inceleyin, ilgilendiğiniz şirketler için teklif verin. Satıcı teklifinizi kabul ederse, hukuki süreç ve ödeme aşamalarına geçilir.',
      },
      {
        q: 'Teklif vermek ücretli mi?',
        a: 'Teklif vermek ücretsizdir. Ancak teklifiniz kabul edildiğinde ve işlem tamamlandığında başarı ücreti ödenir. Bu ücret, satış bedelinin belirli bir yüzdesi olarak hesaplanır.',
      },
      {
        q: 'Şirket bilgilerine nasıl erişebilirim?',
        a: 'Temel şirket bilgileri herkese açıktır. Detaylı finansal veriler, NDA (Gizlilik Sözleşmesi) imzaladıktan sonra paylaşılır. Bazı hassas bilgiler ise sadece ciddi alıcı adaylarına ve ileri aşamalarda açıklanır.',
      },
    ],
  },
  {
    icon: Shield,
    title: 'KYC ve Güvenlik',
    questions: [
      {
        q: 'KYC doğrulaması nedir?',
        a: 'KYC (Know Your Customer - Müşterini Tanı), kullanıcıların kimliklerini doğrulama sürecidir. Kimlik belgesi, adres bilgisi ve şirket belgeleri (varsa) istenir. Bu süreç kara para aklamayı önlemek ve platform güvenliğini sağlamak için zorunludur.',
      },
      {
        q: 'KYC süreci ne kadar sürer?',
        a: 'KYC doğrulaması genellikle 1-3 iş günü sürer. Belgelerinizin net ve eksiksiz olması süreci hızlandırır. Yoğun dönemlerde bu süre uzayabilir.',
      },
      {
        q: 'Verilerim güvende mi?',
        a: 'Kesinlikle. Tüm kişisel ve finansal verileriniz banka düzeyinde şifreleme ile korunur. Verileriniz hiçbir üçüncü taraf ile paylaşılmaz ve sadece yasal zorunluluk durumunda yetkili mercilerle paylaşılabilir.',
      },
    ],
  },
  {
    icon: MessageCircle,
    title: 'Destek ve İletişim',
    questions: [
      {
        q: 'Sorularımı nasıl iletebilirim?',
        a: 'Sorularınız için iletişim formumuzu kullanabilir, destek@antre.com adresine e-posta gönderebilir veya canlı destek hattımızdan bize ulaşabilirsiniz. Ekibimiz en kısa sürede size dönüş yapacaktır.',
      },
      {
        q: 'Anlaşmazlık durumunda ne yapmalıyım?',
        a: 'Antre, alıcı ve satıcı arasındaki anlaşmazlıklarda arabuluculuk hizmeti sunar. Önce platform üzerinden çözüm aranır, gerekirse hukuki danışmanlık ve uzman desteği sağlanır.',
      },
      {
        q: 'Hesabımı nasıl silebilirim?',
        a: 'Hesap silme talebinizi destek ekibimize iletebilirsiniz. Aktif ilan veya işlemi olmayan hesaplar 30 gün içinde silinir. Bazı veriler yasal yükümlülükler nedeniyle belirli bir süre saklanabilir.',
      },
    ],
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-muted/30 py-16 md:py-24">
        <div className="container max-w-4xl text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            Sıkça Sorulan Sorular
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Antre platformu hakkında merak ettiklerinizin cevaplarını burada bulabilirsiniz.
            Başka sorularınız için bize ulaşmaktan çekinmeyin.
          </p>
        </div>
      </section>

      {/* FAQ Content */}
      <section className="py-16">
        <div className="container max-w-4xl">
          <div className="space-y-8">
            {faqCategories.map((category, index) => {
              const Icon = category.icon;
              return (
                <Card key={index}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <h2 className="text-xl font-semibold">{category.title}</h2>
                    </div>
                    
                    <Accordion type="single" className="w-full">
                      {category.questions.map((item, qIndex) => (
                        <AccordionItem key={qIndex} value={`${index}-${qIndex}`}>
                          <AccordionTrigger className="text-left hover:no-underline">
                            <span className="font-medium">{item.q}</span>
                          </AccordionTrigger>
                          <AccordionContent>
                            <p className="text-muted-foreground leading-relaxed">
                              {item.a}
                            </p>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Contact CTA */}
          <div className="mt-12 text-center">
            <p className="text-muted-foreground mb-4">
              Cevabını bulamadığın bir sorun mu var?
            </p>
            <a
              href="/contact"
              className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
            >
              Bize Ulaşın
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
