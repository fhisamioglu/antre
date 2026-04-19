'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Calculator, 
  TrendingUp, 
  Plus, 
  Pencil, 
  Trash2, 
  Save, 
  X,
  BarChart3,
  ArrowLeft,
  Loader2,
  Building2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { adminValuationApi } from '@/lib/api';

interface IndustryMultiplier {
  id: string;
  industry: string;
  lowMultiple: number;
  medianMultiple: number;
  highMultiple: number;
  growthFactor: number;
  profitFactor: number;
  updatedAt: string;
}

interface ValuationStats {
  totalValuations: number;
  publicValuations: number;
  avgEstimatedValue: number;
  topIndustries: { industry: string; count: number; avg_value: number }[];
}

export default function AdminValuationsPage() {
  const [multipliers, setMultipliers] = useState<IndustryMultiplier[]>([]);
  const [stats, setStats] = useState<ValuationStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<IndustryMultiplier>>({});
  const [isCreating, setIsCreating] = useState(false);
  const [createForm, setCreateForm] = useState<Partial<IndustryMultiplier>>({
    lowMultiple: 1.5,
    medianMultiple: 2.5,
    highMultiple: 4.0,
    growthFactor: 1.0,
    profitFactor: 1.0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [multipliersRes, statsRes] = await Promise.all([
        adminValuationApi.getMultipliers(),
        adminValuationApi.getStats(),
      ]);
      setMultipliers(multipliersRes.multipliers);
      setStats(statsRes.stats);
    } catch (err: any) {
      setError(err.message || 'Veriler yüklenirken bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (multiplier: IndustryMultiplier) => {
    setEditingId(multiplier.id);
    setEditForm({ ...multiplier });
  };

  const handleSave = async () => {
    if (!editingId) return;
    
    try {
      await adminValuationApi.updateMultiplier(editingId, {
        lowMultiple: Number(editForm.lowMultiple),
        medianMultiple: Number(editForm.medianMultiple),
        highMultiple: Number(editForm.highMultiple),
        growthFactor: Number(editForm.growthFactor),
        profitFactor: Number(editForm.profitFactor),
      });
      
      setMultipliers(prev => prev.map(m => 
        m.id === editingId ? { ...m, ...editForm } as IndustryMultiplier : m
      ));
      setEditingId(null);
    } catch (err: any) {
      setError(err.message || 'Güncelleme başarısız oldu');
    }
  };

  const handleCreate = async () => {
    try {
      const res = await adminValuationApi.createMultiplier({
        industry: createForm.industry || '',
        lowMultiple: Number(createForm.lowMultiple),
        medianMultiple: Number(createForm.medianMultiple),
        highMultiple: Number(createForm.highMultiple),
        growthFactor: Number(createForm.growthFactor),
        profitFactor: Number(createForm.profitFactor),
      });
      
      setMultipliers(prev => [...prev, res.multiplier]);
      setIsCreating(false);
      setCreateForm({
        lowMultiple: 1.5,
        medianMultiple: 2.5,
        highMultiple: 4.0,
        growthFactor: 1.0,
        profitFactor: 1.0,
      });
    } catch (err: any) {
      setError(err.message || 'Oluşturma başarısız oldu');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bu sektörü silmek istediğinize emin misiniz?')) return;
    
    try {
      await adminValuationApi.deleteMultiplier(id);
      setMultipliers(prev => prev.filter(m => m.id !== id));
    } catch (err: any) {
      setError(err.message || 'Silme başarısız oldu');
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Link href="/dashboard/admin">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Geri
              </Button>
            </Link>
          </div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Calculator className="h-6 w-6" />
            Değerleme Yönetimi
          </h1>
          <p className="text-muted-foreground">
            Sektör çarpanlarını yönetin ve değerleme istatistiklerini görüntüleyin.
          </p>
        </div>
        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Sektör Ekle
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Yeni Sektör Ekle</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Sektör Adı</Label>
                <Input
                  value={createForm.industry || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, industry: e.target.value }))}
                  placeholder="örn: Yapay Zeka"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Düşük Çarpan</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={createForm.lowMultiple}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, lowMultiple: parseFloat(e.target.value) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Medyan Çarpan</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={createForm.medianMultiple}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, medianMultiple: parseFloat(e.target.value) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Yüksek Çarpan</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={createForm.highMultiple}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, highMultiple: parseFloat(e.target.value) }))}
                  />
                </div>
              </div>
              <Button onClick={handleCreate} className="w-full">
                <Save className="mr-2 h-4 w-4" />
                Kaydet
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Toplam Değerleme</CardTitle>
              <Calculator className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalValuations}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Kamuya Açık</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.publicValuations}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ortalama Değer</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(stats.avgEstimatedValue)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sektör Sayısı</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{multipliers.length}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Top Industries */}
      {stats?.topIndustries && stats.topIndustries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>En Çok Değerlenen Sektörler</CardTitle>
            <CardDescription>
              En fazla değerleme yapılan sektörler ve ortalama değerleri
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {stats.topIndustries.map((ind) => (
                <Badge key={ind.industry} variant="secondary" className="px-3 py-1">
                  {ind.industry}
                  <span className="ml-2 text-muted-foreground">
                    ({ind.count} - avg: {formatCurrency(ind.avg_value)})
                  </span>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Multipliers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Sektör Çarpanları</CardTitle>
          <CardDescription>
            Değerleme hesaplamalarında kullanılan sektör çarpanlarını yönetin
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sektör</TableHead>
                <TableHead className="text-right">Düşük</TableHead>
                <TableHead className="text-right">Medyan</TableHead>
                <TableHead className="text-right">Yüksek</TableHead>
                <TableHead className="text-right">Büyüme Faktörü</TableHead>
                <TableHead className="text-right">Kar Faktörü</TableHead>
                <TableHead className="text-right">İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {multipliers.map((multiplier) => (
                <TableRow key={multiplier.id}>
                  <TableCell className="font-medium">
                    {editingId === multiplier.id ? (
                      <Input
                        value={editForm.industry || ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, industry: e.target.value }))}
                        className="w-40"
                      />
                    ) : (
                      multiplier.industry
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === multiplier.id ? (
                      <Input
                        type="number"
                        step="0.1"
                        value={editForm.lowMultiple}
                        onChange={(e) => setEditForm(prev => ({ ...prev, lowMultiple: parseFloat(e.target.value) }))}
                        className="w-20 ml-auto"
                      />
                    ) : (
                      `${multiplier.lowMultiple}x`
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === multiplier.id ? (
                      <Input
                        type="number"
                        step="0.1"
                        value={editForm.medianMultiple}
                        onChange={(e) => setEditForm(prev => ({ ...prev, medianMultiple: parseFloat(e.target.value) }))}
                        className="w-20 ml-auto"
                      />
                    ) : (
                      <span className="font-semibold text-primary">{multiplier.medianMultiple}x</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === multiplier.id ? (
                      <Input
                        type="number"
                        step="0.1"
                        value={editForm.highMultiple}
                        onChange={(e) => setEditForm(prev => ({ ...prev, highMultiple: parseFloat(e.target.value) }))}
                        className="w-20 ml-auto"
                      />
                    ) : (
                      `${multiplier.highMultiple}x`
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === multiplier.id ? (
                      <Input
                        type="number"
                        step="0.1"
                        value={editForm.growthFactor}
                        onChange={(e) => setEditForm(prev => ({ ...prev, growthFactor: parseFloat(e.target.value) }))}
                        className="w-20 ml-auto"
                      />
                    ) : (
                      multiplier.growthFactor
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === multiplier.id ? (
                      <Input
                        type="number"
                        step="0.1"
                        value={editForm.profitFactor}
                        onChange={(e) => setEditForm(prev => ({ ...prev, profitFactor: parseFloat(e.target.value) }))}
                        className="w-20 ml-auto"
                      />
                    ) : (
                      multiplier.profitFactor
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === multiplier.id ? (
                      <div className="flex gap-1 justify-end">
                        <Button size="icon" variant="ghost" onClick={handleSave}>
                          <Save className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => setEditingId(null)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-1 justify-end">
                        <Button size="icon" variant="ghost" onClick={() => handleEdit(multiplier)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => handleDelete(multiplier.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
