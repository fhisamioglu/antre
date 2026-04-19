'use client';

import React, { useState, useEffect } from 'react';
import { Building2, User, MapPin, FileCheck, Check, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Stepper, StepperContent, StepperNavigation } from '@/components/ui/stepper';
import { KycDocumentUpload } from '@/components/forms/KycDocumentUpload';
import { KycStatusCard, KycStatus } from '@/components/kyc/KycStatusBadge';
import { kycApi } from '@/lib/api';
import { cn } from '@/lib/utils';

interface FormData {
  type: 'INDIVIDUAL' | 'COMPANY';
  identityNumber?: string;
  dateOfBirth?: string;
  nationality?: string;
  companyName?: string;
  companyRegistration?: string;
  taxNumber?: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  documents: Record<string, string>;
}

const steps = [
  { id: 'type', label: 'Tip Seçimi', description: 'Bireysel veya Kurumsal' },
  { id: 'info', label: 'Bilgiler', description: 'Kişisel/Kurumsal bilgiler' },
  { id: 'address', label: 'Adres', description: 'İletişim adresi' },
  { id: 'documents', label: 'Belgeler', description: 'Kimlik ve adres belgeleri' },
  { id: 'review', label: 'Kontrol', description: 'Bilgileri gözden geçir' },
];

const documentTypes: Record<string, { id: string; label: string; description: string; required: boolean }[]> = {
  INDIVIDUAL: [
    { id: 'id-front', label: 'Kimlik Ön Yüzü', description: 'Nüfus cüzdanı veya ehliyet ön yüzü', required: true },
    { id: 'id-back', label: 'Kimlik Arka Yüzü', description: 'Nüfus cüzdanı veya ehliyet arka yüzü', required: true },
    { id: 'proof-of-address', label: 'İkametgah Belgesi', description: 'Son 3 ay içinde alınmış fatura veya ikametgah belgesi', required: true },
  ],
  COMPANY: [
    { id: 'company-registration', label: 'Ticaret Sicil Belgesi', description: 'Güncel ticaret sicil gazetesi', required: true },
    { id: 'tax-certificate', label: 'Vergi Levhası', description: 'Güncel vergi levhası', required: true },
    { id: 'signature-circular', label: 'İmza Sirküleri', description: 'Yetkili imza sirküleri', required: true },
    { id: 'authorization-letter', label: 'Yetki Belgesi', description: 'Şirket yetki belgesi (varsa)', required: false },
    { id: 'id-front', label: 'Yetkili Kimlik', description: 'Şirket yetkilisi kimlik ön yüzü', required: true },
  ],
};

export default function KycPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [kycStatus, setKycStatus] = useState<KycStatus | null>(null);
  const [submissionData, setSubmissionData] = useState<{ adminNotes?: string; submittedAt?: string; reviewedAt?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState<FormData>({
    type: 'INDIVIDUAL',
    nationality: 'Türkiye',
    country: 'Türkiye',
    address: '',
    city: '',
    postalCode: '',
    documents: {},
  });

  useEffect(() => {
    fetchKycStatus();
  }, []);

  const fetchKycStatus = async () => {
    try {
      const data = await kycApi.getStatus();
      setKycStatus(data.kycStatus);
      if (data.submission) {
        setSubmissionData(data.submission as { adminNotes?: string; submittedAt?: string; reviewedAt?: string });
      }
    } catch (error) {
      console.error('KYC status error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    switch (step) {
      case 1:
        if (formData.type === 'INDIVIDUAL') {
          if (!formData.identityNumber || formData.identityNumber.length !== 11) {
            newErrors.identityNumber = 'TC Kimlik numarası 11 haneli olmalıdır';
          }
          if (!formData.dateOfBirth) {
            newErrors.dateOfBirth = 'Doğum tarihi gerekli';
          }
        } else {
          if (!formData.companyName || formData.companyName.length < 2) {
            newErrors.companyName = 'Şirket adı gerekli';
          }
          if (!formData.companyRegistration) {
            newErrors.companyRegistration = 'Ticaret sicil numarası gerekli';
          }
          if (!formData.taxNumber) {
            newErrors.taxNumber = 'Vergi numarası gerekli';
          }
        }
        break;
      case 2:
        if (!formData.address || formData.address.length < 10) {
          newErrors.address = 'Adres en az 10 karakter olmalıdır';
        }
        if (!formData.city) {
          newErrors.city = 'Şehir gerekli';
        }
        if (!formData.postalCode) {
          newErrors.postalCode = 'Posta kodu gerekli';
        }
        break;
      case 3:
        const requiredDocs = documentTypes[formData.type].filter(d => d.required);
        const uploadedDocs = Object.keys(formData.documents);
        const missingDocs = requiredDocs.filter(d => !uploadedDocs.includes(d.id));
        if (missingDocs.length > 0) {
          newErrors.documents = `${missingDocs.length} gerekli belge eksik`;
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    }
  };

  const handlePrevious = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
    setErrors({});
  };

  const handleDocumentUpload = (documentType: string, files: { url: string }[]) => {
    if (files.length > 0) {
      setFormData(prev => ({
        ...prev,
        documents: {
          ...prev.documents,
          [documentType]: files[0].url,
        },
      }));
    }
  };

  const handleDocumentRemove = (documentType: string) => {
    setFormData(prev => {
      const newDocs = { ...prev.documents };
      delete newDocs[documentType];
      return { ...prev, documents: newDocs };
    });
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const submitData: Record<string, unknown> = {
        type: formData.type,
        address: formData.address,
        city: formData.city,
        postalCode: formData.postalCode,
        country: formData.country,
        documents: formData.documents,
      };

      if (formData.type === 'INDIVIDUAL') {
        submitData.identityNumber = formData.identityNumber;
        submitData.dateOfBirth = formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString() : undefined;
        submitData.nationality = formData.nationality;
      } else {
        submitData.companyName = formData.companyName;
        submitData.companyRegistration = formData.companyRegistration;
        submitData.taxNumber = formData.taxNumber;
      }

      await kycApi.submit(submitData);
      await fetchKycStatus();
      setCurrentStep(0);
      setFormData({
        type: 'INDIVIDUAL',
        nationality: 'Türkiye',
        country: 'Türkiye',
        address: '',
        city: '',
        postalCode: '',
        documents: {},
      });
    } catch (error: unknown) {
      alert((error as Error).message || 'Başvuru gönderilirken bir hata oluştu');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h3 className="text-lg font-semibold">Hesap Tipi Seçin</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Kimlik doğrulama için hesap tipinizi seçin
              </p>
            </div>
            <RadioGroup
              value={formData.type}
              onValueChange={(value: 'INDIVIDUAL' | 'COMPANY') => 
                setFormData(prev => ({ ...prev, type: value }))
              }
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <Label
                htmlFor="individual"
                className={cn(
                  "flex flex-col items-center p-6 border-2 rounded-lg cursor-pointer transition-all hover:border-primary/50",
                  formData.type === 'INDIVIDUAL' ? "border-primary bg-primary/5" : "border-muted"
                )}
              >
                <RadioGroupItem value="INDIVIDUAL" id="individual" className="sr-only" />
                <User className="h-12 w-12 mb-3 text-primary" />
                <span className="font-semibold">Bireysel</span>
                <span className="text-xs text-muted-foreground text-center mt-1">
                  Şahıs şirketi veya bireysel kullanıcı
                </span>
              </Label>
              <Label
                htmlFor="company"
                className={cn(
                  "flex flex-col items-center p-6 border-2 rounded-lg cursor-pointer transition-all hover:border-primary/50",
                  formData.type === 'COMPANY' ? "border-primary bg-primary/5" : "border-muted"
                )}
              >
                <RadioGroupItem value="COMPANY" id="company" className="sr-only" />
                <Building2 className="h-12 w-12 mb-3 text-primary" />
                <span className="font-semibold">Kurumsal</span>
                <span className="text-xs text-muted-foreground text-center mt-1">
                  Limited veya anonim şirket
                </span>
              </Label>
            </RadioGroup>
          </div>
        );

      case 1:
        return formData.type === 'INDIVIDUAL' ? (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold">Kişisel Bilgiler</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Kimlik doğrulama için kişisel bilgilerinizi girin
              </p>
            </div>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="identityNumber">TC Kimlik Numarası</Label>
                <Input
                  id="identityNumber"
                  value={formData.identityNumber || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, identityNumber: e.target.value }))}
                  placeholder="12345678901"
                  maxLength={11}
                />
                {errors.identityNumber && (
                  <p className="text-sm text-red-500">{errors.identityNumber}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">Doğum Tarihi</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                />
                {errors.dateOfBirth && (
                  <p className="text-sm text-red-500">{errors.dateOfBirth}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="nationality">Uyruk</Label>
                <Input
                  id="nationality"
                  value={formData.nationality || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, nationality: e.target.value }))}
                  placeholder="Türkiye"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold">Şirket Bilgileri</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Şirket bilgilerinizi girin
              </p>
            </div>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="companyName">Şirket Adı</Label>
                <Input
                  id="companyName"
                  value={formData.companyName || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, companyName: e.target.value }))}
                  placeholder="Örnek Şirket A.Ş."
                />
                {errors.companyName && (
                  <p className="text-sm text-red-500">{errors.companyName}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyRegistration">Ticaret Sicil No / MERSIS</Label>
                <Input
                  id="companyRegistration"
                  value={formData.companyRegistration || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, companyRegistration: e.target.value }))}
                  placeholder="0123456789000015"
                />
                {errors.companyRegistration && (
                  <p className="text-sm text-red-500">{errors.companyRegistration}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxNumber">Vergi Numarası</Label>
                <Input
                  id="taxNumber"
                  value={formData.taxNumber || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, taxNumber: e.target.value }))}
                  placeholder="1234567890"
                />
                {errors.taxNumber && (
                  <p className="text-sm text-red-500">{errors.taxNumber}</p>
                )}
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold">Adres Bilgileri</h3>
              <p className="text-muted-foreground text-sm mt-1">
                İletişim adresinizi girin
              </p>
            </div>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="address">Adres</Label>
                <textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Cadde, sokak, bina no, daire no"
                  className="w-full min-h-[100px] px-3 py-2 border rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {errors.address && (
                  <p className="text-sm text-red-500">{errors.address}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">Şehir</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="İstanbul"
                  />
                  {errors.city && (
                    <p className="text-sm text-red-500">{errors.city}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="postalCode">Posta Kodu</Label>
                  <Input
                    id="postalCode"
                    value={formData.postalCode}
                    onChange={(e) => setFormData(prev => ({ ...prev, postalCode: e.target.value }))}
                    placeholder="34000"
                  />
                  {errors.postalCode && (
                    <p className="text-sm text-red-500">{errors.postalCode}</p>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Ülke</Label>
                <Input
                  id="country"
                  value={formData.country}
                  disabled
                />
              </div>
            </div>
          </div>
        );

      case 3: {
        const docs = documentTypes[formData.type];
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold">Belge Yükleme</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Gerekli belgeleri yükleyin (PDF, JPG, PNG - max 5MB)
              </p>
            </div>
            <div className="grid gap-6">
              {docs.map((doc) => (
                <KycDocumentUpload
                  key={doc.id}
                  documentType={doc.id}
                  documentLabel={doc.label}
                  description={doc.description}
                  required={doc.required}
                  value={formData.documents[doc.id] ? [{ 
                    url: formData.documents[doc.id],
                    filename: doc.id,
                    originalName: doc.label,
                    size: 0,
                    type: 'image/jpeg',
                    documentType: doc.id,
                  }] : []}
                  onUpload={(files) => handleDocumentUpload(doc.id, files)}
                  onRemove={() => handleDocumentRemove(doc.id)}
                />
              ))}
            </div>
            {errors.documents && (
              <p className="text-sm text-red-500 text-center">{errors.documents}</p>
            )}
          </div>
        );
      }

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold">Bilgileri Kontrol Edin</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Başvuruyu göndermeden önce bilgilerinizi kontrol edin
              </p>
            </div>
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <User className="h-4 w-4" />
                    {formData.type === 'INDIVIDUAL' ? 'Kişisel Bilgiler' : 'Şirket Bilgileri'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  {formData.type === 'INDIVIDUAL' ? (
                    <>
                      <p><span className="text-muted-foreground">TC Kimlik:</span> {formData.identityNumber}</p>
                      <p><span className="text-muted-foreground">Doğum Tarihi:</span> {formData.dateOfBirth}</p>
                      <p><span className="text-muted-foreground">Uyruk:</span> {formData.nationality}</p>
                    </>
                  ) : (
                    <>
                      <p><span className="text-muted-foreground">Şirket:</span> {formData.companyName}</p>
                      <p><span className="text-muted-foreground">Ticaret Sicil:</span> {formData.companyRegistration}</p>
                      <p><span className="text-muted-foreground">Vergi No:</span> {formData.taxNumber}</p>
                    </>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Adres
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  <p>{formData.address}</p>
                  <p>{formData.city}, {formData.postalCode}</p>
                  <p>{formData.country}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileCheck className="h-4 w-4" />
                    Belgeler ({Object.keys(formData.documents).length} adet)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm space-y-1">
                    {Object.entries(formData.documents).map(([key]) => (
                      <li key={key} className="flex items-center gap-2 text-green-600">
                        <Check className="h-4 w-4" />
                        {documentTypes[formData.type].find(d => d.id === key)?.label || key}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Show status if already submitted or approved
  if (kycStatus && kycStatus !== 'NOT_STARTED') {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCheck className="h-5 w-5" />
              Kimlik Doğrulama Durumu
            </CardTitle>
            <CardDescription>
              Başvurunuzun mevcut durumu
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <KycStatusCard
              status={kycStatus}
              adminNotes={submissionData?.adminNotes}
              submittedAt={submissionData?.submittedAt}
              reviewedAt={submissionData?.reviewedAt}
            />
            {kycStatus === 'REJECTED' && (
              <Button 
                onClick={() => {
                  setKycStatus('NOT_STARTED');
                  setSubmissionData(null);
                }}
                className="w-full"
              >
                Yeni Başvuru Yap
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Kimlik Doğrulama</h1>
        <p className="text-muted-foreground mt-1">
          Hesabınızı doğrulamak için aşağıdaki adımları tamamlayın
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Stepper steps={steps} currentStep={currentStep} />
          
          <StepperContent>
            {renderStepContent()}
          </StepperContent>

          <StepperNavigation
            currentStep={currentStep}
            totalSteps={steps.length}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSubmit={handleSubmit}
            isNextDisabled={currentStep === 3 && Object.keys(formData.documents).length < 2}
            isSubmitting={isSubmitting}
          />
        </CardContent>
      </Card>
    </div>
  );
}
