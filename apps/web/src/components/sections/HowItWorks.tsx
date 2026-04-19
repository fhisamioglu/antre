import { UserPlus, FileSearch, FileCheck, HandshakeIcon } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    title: 'Kaydol ve Doğrulan',
    description: 'Hesap oluşturun, KYC sürecini tamamlayın ve platforma erişim kazanın.',
  },
  {
    icon: FileSearch,
    title: 'Keşfet ve İncele',
    description: 'Detaylı listingleri inceleyin, değerleme araçlarını kullanın.',
  },
  {
    icon: FileCheck,
    title: 'Teklif Ver veya Al',
    description: 'İlgilendiğiniz şirketlere teklif verin veya alınan teklifleri değerlendirin.',
  },
  {
    icon: HandshakeIcon,
    title: 'Güvenli İşlem',
    description: 'Escrow ve hukuki destek ile güvenli şekilde işlemi tamamlayın.',
  },
];

export function HowItWorks() {
  return (
    <section className="py-20 bg-muted/30">
      <div className="container">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Nasıl Çalışır?</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Antre'de şirket alım satımı dört basit adımda gerçekleşir
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                  <step.icon className="h-8 w-8 text-primary" />
                </div>
                <div className="text-sm font-medium text-primary mb-2">
                  Adım {index + 1}
                </div>
                <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
              
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-[60%] w-[80%] h-[2px] bg-border" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}