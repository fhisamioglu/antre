'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  Filter,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  FileText,
  User,
  Building2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Download,
  Shield,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { KycStatusBadge, KycStatus } from '@/components/kyc/KycStatusBadge';
import { adminApi } from '@/lib/api';
import { cn } from '@/lib/utils';

interface KycSubmission {
  id: string;
  userId: string;
  type: 'INDIVIDUAL' | 'COMPANY';
  status: KycStatus;
  documents: Record<string, string>;
  identityNumber?: string;
  dateOfBirth?: string;
  nationality?: string;
  companyName?: string;
  companyRegistration?: string;
  taxNumber?: string;
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  adminNotes?: string;
  submittedAt: string;
  reviewedAt?: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

const statusOptions = [
  { value: 'all', label: 'Tümü' },
  { value: 'PENDING', label: 'Bekleyen' },
  { value: 'IN_REVIEW', label: 'İnceleniyor' },
  { value: 'APPROVED', label: 'Onaylanan' },
  { value: 'REJECTED', label: 'Reddedilen' },
];

const documentLabels: Record<string, string> = {
  'id-front': 'Kimlik Ön Yüzü',
  'id-back': 'Kimlik Arka Yüzü',
  'passport': 'Pasaport',
  'proof-of-address': 'İkametgah Belgesi',
  'company-registration': 'Şirket Ticaret Sicil Belgesi',
  'tax-certificate': 'Vergi Levhası',
  'signature-circular': 'İmza Sirküleri',
  'authorization-letter': 'Yetki Belgesi',
};

export default function AdminKycPage() {
  const searchParams = useSearchParams();
  
  const [submissions, setSubmissions] = useState<KycSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<KycSubmission | null>(null);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewAction, setReviewAction] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewingDocument, setViewingDocument] = useState<{ url: string; label: string } | null>(null);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') || 'all');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const fetchSubmissions = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      };
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      if (searchQuery) {
        params.search = searchQuery;
      }
      
      const data = await adminApi.getKycSubmissions(params);
      setSubmissions(data.submissions);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Error fetching KYC submissions:', error);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, statusFilter, searchQuery]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchSubmissions();
  };

  const handleReview = async () => {
    if (!selectedSubmission || !reviewAction) return;
    
    setIsSubmitting(true);
    try {
      await adminApi.reviewKyc(
        selectedSubmission.id,
        reviewAction === 'APPROVE' ? 'APPROVED' : 'REJECTED',
        reviewNotes
      );
      
      // Update local state
      setSubmissions(prev => 
        prev.map(sub => 
          sub.id === selectedSubmission.id 
            ? { 
                ...sub, 
                status: reviewAction === 'APPROVE' ? 'APPROVED' : 'REJECTED',
                adminNotes: reviewNotes,
                reviewedAt: new Date().toISOString(),
              }
            : sub
        )
      );
      
      setIsReviewDialogOpen(false);
      setSelectedSubmission(null);
      setReviewNotes('');
      setReviewAction(null);
    } catch (error) {
      console.error('Error reviewing KYC:', error);
      alert('İşlem sırasında bir hata oluştu');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartReview = async (submission: KycSubmission) => {
    try {
      // Update status to IN_REVIEW
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/kyc/admin/${submission.id}/start-review`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });
      
      // Update local state
      setSubmissions(prev => 
        prev.map(sub => 
          sub.id === submission.id 
            ? { ...sub, status: 'IN_REVIEW' }
            : sub
        )
      );
    } catch (error) {
      console.error('Error starting review:', error);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getDocumentTypeIcon = (docType: string) => {
    if (docType.includes('id') || docType.includes('passport')) {
      return <User className="h-4 w-4" />;
    }
    if (docType.includes('company') || docType.includes('tax')) {
      return <Building2 className="h-4 w-4" />;
    }
    return <FileText className="h-4 w-4" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">KYC Başvuruları</h1>
          <p className="text-muted-foreground mt-1">
            Kimlik doğrulama başvurularını yönetin
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchSubmissions}>
            <Loader2 className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
            Yenile
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="İsim, e-posta veya şirket ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={(value) => value && setStatusFilter(value)}>
              <SelectTrigger className="w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Durum filtresi" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleSearch}>Ara</Button>
          </div>
        </CardContent>
      </Card>

      {/* Submissions List */}
      <Card>
        <CardHeader>
          <CardTitle>Başvurular</CardTitle>
          <CardDescription>
            Toplam {pagination.total} başvuru bulundu
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : submissions.length === 0 ? (
            <div className="text-center py-12">
              <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Başvuru bulunamadı</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Başvuran</th>
                    <th className="text-left py-3 px-4 font-medium">Tip</th>
                    <th className="text-left py-3 px-4 font-medium">Durum</th>
                    <th className="text-left py-3 px-4 font-medium">Gönderim Tarihi</th>
                    <th className="text-left py-3 px-4 font-medium">Belgeler</th>
                    <th className="text-right py-3 px-4 font-medium">İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((submission) => (
                    <tr key={submission.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                            {submission.type === 'INDIVIDUAL' ? (
                              <User className="h-4 w-4 text-primary" />
                            ) : (
                              <Building2 className="h-4 w-4 text-primary" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-sm">
                              {submission.user.firstName} {submission.user.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {submission.user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="secondary">
                          {submission.type === 'INDIVIDUAL' ? 'Bireysel' : 'Kurumsal'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <KycStatusBadge status={submission.status} size="sm" />
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {formatDate(submission.submittedAt)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="outline">
                          {Object.keys(submission.documents || {}).length} belge
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {submission.status === 'PENDING' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleStartReview(submission)}
                              title="İncelemeye Al"
                            >
                              <Clock className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedSubmission(submission);
                              setIsReviewDialogOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && submissions.length > 0 && (
            <div className="flex items-center justify-between mt-6">
              <p className="text-sm text-muted-foreground">
                Sayfa {pagination.page} / {pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page === pagination.totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Review Dialog */}
      <Dialog open={isReviewDialogOpen} onOpenChange={setIsReviewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              KYC Başvuru Detayı
            </DialogTitle>
            <DialogDescription>
              Başvuru bilgilerini inceleyin ve onaylayın veya reddedin
            </DialogDescription>
          </DialogHeader>

          {selectedSubmission && (
            <div className="space-y-6">
              {/* User Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Kullanıcı Bilgileri
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  <p><span className="text-muted-foreground">Ad Soyad:</span> {selectedSubmission.user.firstName} {selectedSubmission.user.lastName}</p>
                  <p><span className="text-muted-foreground">E-posta:</span> {selectedSubmission.user.email}</p>
                  <p><span className="text-muted-foreground">Rol:</span> {selectedSubmission.user.role}</p>
                </CardContent>
              </Card>

              {/* Submission Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    {selectedSubmission.type === 'INDIVIDUAL' ? <User className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                    {selectedSubmission.type === 'INDIVIDUAL' ? 'Kişisel Bilgiler' : 'Şirket Bilgileri'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  {selectedSubmission.type === 'INDIVIDUAL' ? (
                    <>
                      <p><span className="text-muted-foreground">TC Kimlik:</span> {selectedSubmission.identityNumber}</p>
                      <p><span className="text-muted-foreground">Doğum Tarihi:</span> {selectedSubmission.dateOfBirth ? new Date(selectedSubmission.dateOfBirth).toLocaleDateString('tr-TR') : '-'}</p>
                      <p><span className="text-muted-foreground">Uyruk:</span> {selectedSubmission.nationality}</p>
                    </>
                  ) : (
                    <>
                      <p><span className="text-muted-foreground">Şirket Adı:</span> {selectedSubmission.companyName}</p>
                      <p><span className="text-muted-foreground">Ticaret Sicil:</span> {selectedSubmission.companyRegistration}</p>
                      <p><span className="text-muted-foreground">Vergi No:</span> {selectedSubmission.taxNumber}</p>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Address */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Adres Bilgileri</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  <p>{selectedSubmission.address}</p>
                  <p>{selectedSubmission.city}, {selectedSubmission.postalCode}</p>
                  <p>{selectedSubmission.country}</p>
                </CardContent>
              </Card>

              {/* Documents */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Yüklenen Belgeler
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.entries(selectedSubmission.documents || {}).map(([key, url]) => (
                      <div 
                        key={key} 
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                        onClick={() => setViewingDocument({ url, label: documentLabels[key] || key })}
                      >
                        <div className="flex items-center gap-3">
                          {getDocumentTypeIcon(key)}
                          <span className="text-sm">{documentLabels[key] || key}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <a 
                            href={url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button variant="ghost" size="sm">
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Review Notes */}
              {(selectedSubmission.status === 'PENDING' || selectedSubmission.status === 'IN_REVIEW') && (
                <div className="space-y-2">
                  <Label htmlFor="reviewNotes">İnceleme Notları</Label>
                  <Textarea
                    id="reviewNotes"
                    placeholder="Reddetme nedenini veya onay notlarını yazın..."
                    value={reviewNotes}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setReviewNotes(e.target.value)}
                    rows={3}
                  />
                </div>
              )}

              {/* Previous Admin Notes */}
              {selectedSubmission.adminNotes && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm font-medium mb-1">Önceki İnceleme Notu:</p>
                  <p className="text-sm text-muted-foreground">{selectedSubmission.adminNotes}</p>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setIsReviewDialogOpen(false);
                setReviewNotes('');
                setReviewAction(null);
              }}
            >
              Kapat
            </Button>
            {selectedSubmission && (selectedSubmission.status === 'PENDING' || selectedSubmission.status === 'IN_REVIEW') && (
              <>
                <Button
                  variant="destructive"
                  onClick={() => setReviewAction('REJECT')}
                  disabled={isSubmitting}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Reddet
                </Button>
                <Button
                  variant="default"
                  onClick={() => setReviewAction('APPROVE')}
                  disabled={isSubmitting}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Onayla
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog */}
      <Dialog open={!!reviewAction} onOpenChange={() => setReviewAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewAction === 'APPROVE' ? 'Başvuruyu Onayla' : 'Başvuruyu Reddet'}
            </DialogTitle>
            <DialogDescription>
              {reviewAction === 'APPROVE' 
                ? 'Bu başvuruyu onaylamak istediğinize emin misiniz?' 
                : 'Bu başvuruyu reddetmek istediğinize emin misiniz? Reddetme nedeni belirtmeniz önerilir.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setReviewAction(null)}>
              İptal
            </Button>
            <Button
              variant={reviewAction === 'APPROVE' ? 'default' : 'destructive'}
              onClick={handleReview}
              disabled={isSubmitting}
              className={reviewAction === 'APPROVE' ? 'bg-green-600 hover:bg-green-700' : ''}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : reviewAction === 'APPROVE' ? (
                <CheckCircle2 className="h-4 w-4 mr-2" />
              ) : (
                <XCircle className="h-4 w-4 mr-2" />
              )}
              {reviewAction === 'APPROVE' ? 'Onayla' : 'Reddet'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Document Viewer Dialog */}
      <Dialog open={!!viewingDocument} onOpenChange={() => setViewingDocument(null)}>
        <DialogContent className="max-w-5xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {viewingDocument?.label}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-[60vh] bg-muted rounded-lg overflow-hidden">
            {viewingDocument?.url && (
              viewingDocument.url.toLowerCase().endsWith('.pdf') ? (
                <iframe
                  src={viewingDocument.url}
                  className="w-full h-[60vh]"
                  title={viewingDocument.label}
                />
              ) : (
                <img
                  src={viewingDocument.url}
                  alt={viewingDocument.label}
                  className="w-full h-[60vh] object-contain"
                />
              )
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingDocument(null)}>
              Kapat
            </Button>
            <a 
              href={viewingDocument?.url} 
              target="_blank" 
              rel="noopener noreferrer"
              download
            >
              <Button>
                <Download className="h-4 w-4 mr-2" />
                İndir
              </Button>
            </a>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
