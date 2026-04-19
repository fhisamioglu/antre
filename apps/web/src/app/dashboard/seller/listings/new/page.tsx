'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Stepper } from '@/components/ui/stepper';
import { listingsApi } from '@/lib/api';
import {
  Building2,
  DollarSign,
  TrendingUp,
  Tag,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Save,
} from 'lucide-react';

const steps = [
  { id: 'basic', label: 'Temel Bilgiler', description: 'Şirket bilgileri' },
  { id: 'financials', label: 'Finansallar', description: 'Gelir ve büyüme' },
  { id: 'details', label: 'Detaylar', description: 'Metrikler ve stack' },
  { id: 'pricing', label: 'Fiyatlandırma', description: 'İstenen fiyat' },
  { id: 'review', label: 'Önizleme', description: 'Kontrol ve gönder' },
];

const industries = [
  'Yazılım',
  'E-ticaret',
  'SaaS',
  'Mobil Uygulama',
  'Marketplace',
  'Fintech',
  'Sağlık',
  'Eğitim',
  'Oyun',
  'Diğer',
];

const techOptions = [
  'React',
  'Next.js',
  'Node.js',
  'Python',
  'Django',
  'Ruby on Rails',
  'PHP',
  'Laravel',
  'Vue.js',
  'Angular',
  'React Native',
  'Flutter',
  'Swift',
  'Kotlin',
  'AWS',
  'Google Cloud',
  'Azure',
  'Docker',
  'Kubernetes',
  'PostgreSQL',
  'MySQL',
  'MongoDB',
  'Redis',
];

const employeeRanges = [
  '1-5',
  '6-10',
  '11-25',
  '26-50',
  '51-100',
  '100+',
];

export default function CreateListingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    // Step 1: Basic Info
    title: '',
    description: '',
    shortDescription: '',
    industry: '',
    subIndustry: '',
    location: '',
    yearFounded: '',
    employeeCount: '',

    // Step 2: Financials
    mrr: '',
    arr: '',
    growthRate: '',
    profitMargin: '',
    churnRate: '',
    ltv: '',
    cac: '',

    // Step 3: Details
    activeUsers: '',
    totalCustomers: '',
    monthlyTraffic: '',
    techStack: [] as string[],
    reasonForSelling: '',
    includedAssets: '',

    // Step 4: Pricing
    askingPrice: '',
  });

  const updateField = (field: string, value: string | string[]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const validateStep = (step: number): boolean => {
    setError(null);

    switch (step) {
      case 0:
        if (!formData.title.trim() || formData.title.length < 5) {
          setError('Başlık en az 5 karakter olmalıdır');
          return false;
        }
        if (!formData.description.trim() || formData.description.length < 50) {
          setError('Açıklama en az 50 karakter olmalıdır');
          return false;
        }
        if (!formData.industry) {
          setError('Sektör seçimi zorunludur');
          return false;
        }
        if (!formData.location) {
          setError('Konum bilgisi zorunludur');
          return false;
        }
        return true;

      case 1:
        if (!formData.mrr && !formData.arr) {
          setError('MRR veya ARR bilgisi girilmelidir');
          return false;
        }
        return true;

      case 3:
        if (!formData.askingPrice || parseFloat(formData.askingPrice) <= 0) {
          setError('Geçerli bir fiyat girilmelidir');
          return false;
        }
        return true;

      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
    setError(null);
  };

  const handleSubmit = async (asDraft: boolean = false) => {
    if (!validateStep(3)) return;

    setLoading(true);
    setError(null);

    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        shortDescription: formData.shortDescription || undefined,
        industry: formData.industry,
        subIndustry: formData.subIndustry || undefined,
        location: formData.location,
        yearFounded: formData.yearFounded ? parseInt(formData.yearFounded) : undefined,
        employeeCount: formData.employeeCount || undefined,
        askingPrice: parseFloat(formData.askingPrice),
        financials: {
          mrr: formData.mrr ? parseFloat(formData.mrr) : undefined,
          arr: formData.arr ? parseFloat(formData.arr) : undefined,
          growthRate: formData.growthRate ? parseFloat(formData.growthRate) : undefined,
          profitMargin: formData.profitMargin ? parseFloat(formData.profitMargin) : undefined,
          churnRate: formData.churnRate ? parseFloat(formData.churnRate) : undefined,
          ltv: formData.ltv ? parseFloat(formData.ltv) : undefined,
          cac: formData.cac ? parseFloat(formData.cac) : undefined,
        },
        metrics: {
          activeUsers: formData.activeUsers ? parseInt(formData.activeUsers) : undefined,
          totalCustomers: formData.totalCustomers ? parseInt(formData.totalCustomers) : undefined,
          traffic: formData.monthlyTraffic
            ? { monthly: parseInt(formData.monthlyTraffic) }
            : undefined,
        },
        techStack: formData.techStack,
        reasonForSelling: formData.reasonForSelling || undefined,
        includedAssets: formData.includedAssets || undefined,
      };

      const response = await listingsApi.create(payload);

      if (!asDraft && response.listing) {
        await listingsApi.submit(response.listing.id);
      }

      router.push('/dashboard/seller/listings');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'İlan oluşturulurken bir hata oluştu';
      setError(errorMessage);
      console.error('Failed to create listing:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: string) => {
    if (!price) return '';
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(parseFloat(price));
  };

  // Step 1: Basic Info
  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="title">İlan Başlığı *</Label>
        <Input
          id="title"
          placeholder="Örn: SaaS Tabanlı Muhasebe Yazılımı"
          value={formData.title}
          onChange={(e) => updateField('title', e.target.value)}
        />
        <p className="text-sm text-muted-foreground">
          İlanınızın başlığı en az 5 karakter olmalıdır
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="shortDescription">Kısa Açıklama</Label>
        <Textarea
          id="shortDescription"
          placeholder="Şirketinizi kısaca tanıtın (kartta görünecek)"
          value={formData.shortDescription}
          onChange={(e) => updateField('shortDescription', e.target.value)}
          maxLength={500}
        />
        <p className="text-sm text-muted-foreground">
          {formData.shortDescription.length}/500 karakter
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Detaylı Açıklama *</Label>
        <Textarea
          id="description"
          placeholder="Şirketinizi detaylı olarak anlatın..."
          value={formData.description}
          onChange={(e) => updateField('description', e.target.value)}
          rows={6}
        />
        <p className="text-sm text-muted-foreground">
          En az 50 karakter olmalıdır
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Sektör *</Label>
          <div className="flex flex-wrap gap-2">
            {industries.map((ind) => (
              <button
                key={ind}
                onClick={() => updateField('industry', ind)}
                className={`px-3 py-1.5 text-sm rounded-full border transition-all ${
                  formData.industry === ind
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background hover:bg-muted border-border'
                }`}
              >
                {ind}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="subIndustry">Alt Sektör</Label>
          <Input
            id="subIndustry"
            placeholder="Örn: Finansal Yazılım"
            value={formData.subIndustry}
            onChange={(e) => updateField('subIndustry', e.target.value)}
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="location">Konum *</Label>
          <Input
            id="location"
            placeholder="Örn: İstanbul"
            value={formData.location}
            onChange={(e) => updateField('location', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="yearFounded">Kuruluş Yılı</Label>
          <Input
            id="yearFounded"
            type="number"
            placeholder="Örn: 2020"
            value={formData.yearFounded}
            onChange={(e) => updateField('yearFounded', e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Çalışan Sayısı</Label>
        <div className="flex flex-wrap gap-2">
          {employeeRanges.map((range) => (
            <button
              key={range}
              onClick={() => updateField('employeeCount', range)}
              className={`px-3 py-1.5 text-sm rounded-full border transition-all ${
                formData.employeeCount === range
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background hover:bg-muted border-border'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // Step 2: Financials
  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="mrr">Aylık Tekrarlayan Gelir (MRR)</Label>
          <Input
            id="mrr"
            type="number"
            placeholder="USD cinsinden"
            value={formData.mrr}
            onChange={(e) => updateField('mrr', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="arr">Yıllık Tekrarlayan Gelir (ARR)</Label>
          <Input
            id="arr"
            type="number"
            placeholder="USD cinsinden"
            value={formData.arr}
            onChange={(e) => updateField('arr', e.target.value)}
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="growthRate">Büyüme Oranı (%)</Label>
          <Input
            id="growthRate"
            type="number"
            placeholder="Yıllık % büyüme"
            value={formData.growthRate}
            onChange={(e) => updateField('growthRate', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="profitMargin">Kar Marjı (%)</Label>
          <Input
            id="profitMargin"
            type="number"
            placeholder="Net kar marjı"
            value={formData.profitMargin}
            onChange={(e) => updateField('profitMargin', e.target.value)}
          />
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="churnRate">Churn Oranı (%)</Label>
          <Input
            id="churnRate"
            type="number"
            step="0.1"
            placeholder="Aylık churn"
            value={formData.churnRate}
            onChange={(e) => updateField('churnRate', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ltv">LTV (USD)</Label>
          <Input
            id="ltv"
            type="number"
            placeholder="Müşteri yaşam boyu değeri"
            value={formData.ltv}
            onChange={(e) => updateField('ltv', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cac">CAC (USD)</Label>
          <Input
            id="cac"
            type="number"
            placeholder="Müşteri edinme maliyeti"
            value={formData.cac}
            onChange={(e) => updateField('cac', e.target.value)}
          />
        </div>
      </div>
    </div>
  );

  // Step 3: Details
  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="activeUsers">Aktif Kullanıcılar</Label>
          <Input
            id="activeUsers"
            type="number"
            placeholder="Günlük/aylık aktif"
            value={formData.activeUsers}
            onChange={(e) => updateField('activeUsers', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="totalCustomers">Toplam Müşteri</Label>
          <Input
            id="totalCustomers"
            type="number"
            placeholder="Ödemeli müşteri sayısı"
            value={formData.totalCustomers}
            onChange={(e) => updateField('totalCustomers', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="monthlyTraffic">Aylık Trafik</Label>
          <Input
            id="monthlyTraffic"
            type="number"
            placeholder="Web sitesi ziyaretçisi"
            value={formData.monthlyTraffic}
            onChange={(e) => updateField('monthlyTraffic', e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Teknoloji Stack</Label>
        <div className="flex flex-wrap gap-2">
          {techOptions.map((tech) => (
            <button
              key={tech}
              onClick={() => {
                const current = formData.techStack;
                if (current.includes(tech)) {
                  updateField('techStack', current.filter((t) => t !== tech));
                } else {
                  updateField('techStack', [...current, tech]);
                }
              }}
              className={`px-3 py-1.5 text-sm rounded-full border transition-all ${
                formData.techStack.includes(tech)
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background hover:bg-muted border-border'
              }`}
            >
              {tech}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reasonForSelling">Satış Nedeni</Label>
        <Textarea
          id="reasonForSelling"
          placeholder="Neden şirketinizi satıyorsunuz?"
          value={formData.reasonForSelling}
          onChange={(e) => updateField('reasonForSelling', e.target.value)}
          rows={4}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="includedAssets">Dahil Olan Varlıklar</Label>
        <Textarea
          id="includedAssets"
          placeholder="Hangi varlıklar satışa dahil? (Domain, kod, sosyal medya hesapları vb.)"
          value={formData.includedAssets}
          onChange={(e) => updateField('includedAssets', e.target.value)}
          rows={4}
        />
      </div>
    </div>
  );

  // Step 4: Pricing
  const renderStep4 = () => (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="askingPrice">İstenen Fiyat (USD) *</Label>
        <Input
          id="askingPrice"
          type="number"
          placeholder="Örn: 50000"
          value={formData.askingPrice}
          onChange={(e) => updateField('askingPrice', e.target.value)}
          className="text-lg"
        />
        {formData.askingPrice && (
          <p className="text-2xl font-bold text-primary">
            {formatPrice(formData.askingPrice)}
          </p>
        )}
      </div>

      <Card className="bg-muted/50">
        <CardHeader>
          <CardTitle className="text-base">Fiyatlandırma İpuçları</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>{`• ARR'nin 3-7 katı genellikle makul bir aralıktır`}</p>
          <p>{`• MRR'nin 30-50 katı da yaygın bir ölçüttür`}</p>
          <p>• Büyüme oranınız yüksekse daha yüksek çarpan uygulanabilir</p>
          <p>• Değerleme aracımızı kullanarak daha doğru bir tahmin alabilirsiniz</p>
        </CardContent>
      </Card>
    </div>
  );

  // Step 5: Review
  const renderStep5 = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>İlan Önizlemesi</CardTitle>
          <CardDescription>
            Bilgilerinizi kontrol edin ve yayınlayın
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <h4 className="font-semibold">{formData.title}</h4>
            <p className="text-sm text-muted-foreground">
              {formData.shortDescription || formData.description.slice(0, 200)}...
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Sektör:</span>{' '}
              <Badge variant="secondary">{formData.industry}</Badge>
            </div>
            <div>
              <span className="text-muted-foreground">Konum:</span>{' '}
              {formData.location}
            </div>
            {formData.yearFounded && (
              <div>
                <span className="text-muted-foreground">Kuruluş:</span>{' '}
                {formData.yearFounded}
              </div>
            )}
            {formData.employeeCount && (
              <div>
                <span className="text-muted-foreground">Çalışan:</span>{' '}
                {formData.employeeCount}
              </div>
            )}
          </div>

          {(formData.mrr || formData.arr) && (
            <div className="border-t pt-4">
              <h5 className="font-medium mb-2">Finansallar</h5>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {formData.mrr && (
                  <div>
                    <span className="text-muted-foreground">MRR:</span>{' '}
                    {formatPrice(formData.mrr)}
                  </div>
                )}
                {formData.arr && (
                  <div>
                    <span className="text-muted-foreground">ARR:</span>{' '}
                    {formatPrice(formData.arr)}
                  </div>
                )}
                {formData.growthRate && (
                  <div>
                    <span className="text-muted-foreground">Büyüme:</span>{' '}
                    %{formData.growthRate}
                  </div>
                )}
              </div>
            </div>
          )}

          {formData.techStack.length > 0 && (
            <div className="border-t pt-4">
              <h5 className="font-medium mb-2">Teknolojiler</h5>
              <div className="flex flex-wrap gap-1">
                {formData.techStack.map((tech) => (
                  <Badge key={tech} variant="outline" className="text-xs">
                    {tech}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="border-t pt-4">
            <h5 className="font-medium mb-2">İstenen Fiyat</h5>
            <p className="text-2xl font-bold text-primary">
              {formatPrice(formData.askingPrice)}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Yeni İlan Oluştur</h1>
        <p className="text-muted-foreground">
          Şirketinizi satmak için aşağıdaki adımları tamamlayın
        </p>
      </div>

      {/* Stepper */}
      <div className="mb-8">
        <Stepper steps={steps} currentStep={currentStep} />
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Step Content */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {currentStep === 0 && <Building2 className="h-5 w-5" />}
            {currentStep === 1 && <DollarSign className="h-5 w-5" />}
            {currentStep === 2 && <TrendingUp className="h-5 w-5" />}
            {currentStep === 3 && <Tag className="h-5 w-5" />}
            {currentStep === 4 && <CheckCircle className="h-5 w-5" />}
            {steps[currentStep].label}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {currentStep === 0 && renderStep1()}
          {currentStep === 1 && renderStep2()}
          {currentStep === 2 && renderStep3()}
          {currentStep === 3 && renderStep4()}
          {currentStep === 4 && renderStep5()}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between mt-6">
        <Button
          variant="outline"
          onClick={handlePrev}
          disabled={currentStep === 0 || loading}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Geri
        </Button>

        {currentStep < steps.length - 1 ? (
          <Button onClick={handleNext} disabled={loading}>
            İleri
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        ) : (
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => handleSubmit(true)}
              disabled={loading}
            >
              <Save className="h-4 w-4 mr-2" />
              Taslak Olarak Kaydet
            </Button>
            <Button onClick={() => handleSubmit(false)} disabled={loading}>
              {loading ? 'Gönderiliyor...' : 'İncelemeye Gönder'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
