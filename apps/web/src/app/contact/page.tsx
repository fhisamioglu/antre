'use client';

import { useState } from 'react';
import { Metadata } from 'next';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  Send,
  MessageSquare,
  CheckCircle
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'İletişim | Antre',
  description: 'Antre ekibiyle iletişime geçin. Sorularınız, önerileriniz veya destek talepleriniz için bize ulaşın.',
};

const contactInfo = [
  {
    icon: Mail,
    title: 'E-posta',
    value: 'info@antre.com',
    description: '7/24 bize e-posta gönderebilirsiniz',
  },
  {
    icon: Phone,
    title: 'Telefon',
    value: '+90 212 123 45 67',
    description: 'Pazartesi-Cuma 09:00-18:00',
  },
  {
    icon: MapPin,
    title: 'Adres',
    value: 'İstanbul, Türkiye',
    description: 'Levent, Beşiktaş/İstanbul',
  },
  {
    icon: Clock,
    title: 'Çalışma Saatleri',
    value: '09:00 - 18:00',
    description: 'Pazartesi - Cuma',
  },
];

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulate form submission
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setLoading(false);
    setSubmitted(true);
    
    // Reset after 3 seconds
    setTimeout(() => {
      setSubmitted(false);
      setFormData({ name: '', email: '', subject: '', message: '' });
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-muted/30 py-16 md:py-24">
        <div className="container max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
            <MessageSquare className="h-4 w-4" />
            İletişim
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            Bizimle İletişime Geçin
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Sorularınız, önerileriniz veya destek talepleriniz için bize ulaşın. 
            Ekibimiz en kısa sürede size dönüş yapacaktır.
          </p>
        </div>
      </section>

      {/* Contact Info Cards */}
      <section className="py-12 -mt-8">
        <div className="container max-w-6xl">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {contactInfo.map((info, index) => {
              const Icon = info.icon;
              return (
                <Card key={index}>
                  <CardContent className="p-6 text-center">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="font-semibold mb-1">{info.title}</h3>
                    <p className="text-primary font-medium mb-1">{info.value}</p>
                    <p className="text-sm text-muted-foreground">{info.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="py-16">
        <div className="container max-w-4xl">
          <div className="grid md:grid-cols-5 gap-8">
            {/* Form */}
            <div className="md:col-span-3">
              <Card>
                <CardContent className="p-6">
                  {submitted ? (
                    <div className="text-center py-12">
                      <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                        <CheckCircle className="h-8 w-8 text-green-600" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2">Mesajınız Gönderildi!</h3>
                      <p className="text-muted-foreground">
                        En kısa sürede size dönüş yapacağız.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div>
                        <h2 className="text-xl font-semibold mb-2">Bize Yazın</h2>
                        <p className="text-sm text-muted-foreground">
                          Aşağıdaki formu doldurarak bize mesaj gönderebilirsiniz.
                        </p>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="name">Ad Soyad *</Label>
                          <Input
                            id="name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="Adınız ve soyadınız"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="email">E-posta *</Label>
                          <Input
                            id="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            placeholder="ornek@email.com"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="subject">Konu *</Label>
                        <Select
                          value={formData.subject}
                          onValueChange={(value) => setFormData({ ...formData, subject: value || '' })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Konu seçin" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">Genel Bilgi</SelectItem>
                            <SelectItem value="support">Teknik Destek</SelectItem>
                            <SelectItem value="sales">Satış</SelectItem>
                            <SelectItem value="partnership">İş Birliği</SelectItem>
                            <SelectItem value="feedback">Öneri/Şikayet</SelectItem>
                            <SelectItem value="other">Diğer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="message">Mesajınız *</Label>
                        <Textarea
                          id="message"
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          placeholder="Mesajınızı buraya yazın..."
                          rows={5}
                          required
                        />
                      </div>

                      <Button 
                        type="submit" 
                        className="w-full"
                        disabled={loading}
                      >
                        {loading ? (
                          'Gönderiliyor...'
                        ) : (
                          <>
                            <Send className="mr-2 h-4 w-4" />
                            Mesaj Gönder
                          </>
                        )}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* FAQ Sidebar */}
            <div className="md:col-span-2">
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold mb-4">Sıkça Sorulan Sorular</h3>
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium mb-1">Yanıt süreniz nedir?</h4>
                      <p className="text-sm text-muted-foreground">
                        Genellikle 24 saat içinde yanıt veriyoruz.
                      </p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium mb-1">Acil durumlar için?</h4>
                      <p className="text-sm text-muted-foreground">
                        Destek hattımızı arayabilirsiniz: +90 212 123 45 67
                      </p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium mb-1">Canlı destek var mı?</h4>
                      <p className="text-sm text-muted-foreground">
                        Platform üzerinden canlı destek hattımız aktiftir.
                      </p>
                    </div>
                  </div>
                  
                  <div className="mt-6 pt-6 border-t">
                    <a 
                      href="/faq"
                      className="text-primary hover:underline text-sm"
                    >
                      Tüm SSS'leri Görüntüle →
                    </a>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="py-16 bg-muted/30">
        <div className="container max-w-6xl">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-semibold mb-2">Ofisimiz</h2>
            <p className="text-muted-foreground">
              Levent Mahallesi, Çamlık Sokak No:1, Beşiktaş/İstanbul
            </p>
          </div>
          
          {/* Placeholder for map */}
          <div className="bg-muted rounded-lg h-[400px] flex items-center justify-center">
            <div className="text-center">
              <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                Harita entegrasyonu için API anahtarı gereklidir.
                <br />
                (Google Maps veya benzeri bir servis entegre edilebilir)
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
