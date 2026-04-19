'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { userApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Heart, 
  Search,
  Building2,
  MapPin,
  DollarSign,
  TrendingUp,
  ArrowRight,
  Trash2
} from 'lucide-react';

interface Favorite {
  id: string;
  createdAt: string;
  listing: {
    id: string;
    title: string;
    slug: string;
    askingPrice: number;
    estimatedValue: number | null;
    industry: string;
    location: string;
    status: string;
  };
}

const industryOptions = [
  { value: 'all', label: 'Tüm Sektörler' },
  { value: 'Technology', label: 'Teknoloji' },
  { value: 'E-commerce', label: 'E-ticaret' },
  { value: 'SaaS', label: 'SaaS' },
  { value: 'Fintech', label: 'Fintech' },
  { value: 'Healthcare', label: 'Sağlık' },
  { value: 'Education', label: 'Eğitim' },
  { value: 'Other', label: 'Diğer' },
];

export default function BuyerFavoritesPage() {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [filteredFavorites, setFilteredFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState('all');

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const data = await userApi.getFavorites();
        setFavorites(data.favorites || []);
        setFilteredFavorites(data.favorites || []);
      } catch (error) {
        console.error('Failed to fetch favorites:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, []);

  useEffect(() => {
    let filtered = favorites;

    if (searchQuery) {
      filtered = filtered.filter(
        (fav) =>
          fav.listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          fav.listing.industry.toLowerCase().includes(searchQuery.toLowerCase()) ||
          fav.listing.location.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (industryFilter !== 'all') {
      filtered = filtered.filter((fav) => fav.listing.industry === industryFilter);
    }

    setFilteredFavorites(filtered);
  }, [searchQuery, industryFilter, favorites]);

  const handleRemoveFavorite = async (listingId: string) => {
    if (!confirm('Bu ilanı favorilerden kaldırmak istediğinize emin misiniz?')) return;

    try {
      await userApi.removeFavorite(listingId);
      setFavorites(favorites.filter((f) => f.listing.id !== listingId));
    } catch (error) {
      console.error('Failed to remove favorite:', error);
      alert('İlan favorilerden kaldırılırken bir hata oluştu.');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Favori İlanlarım</h1>
          <p className="text-muted-foreground">
            Kaydettiğiniz ilanları görüntüleyin ve yönetin.
          </p>
        </div>
        <Link href="/listings">
          <Button variant="outline">
            <Search className="mr-2 h-4 w-4" />
            Yeni İlan Ara
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="İlan ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={industryFilter} onValueChange={(value) => value && setIndustryFilter(value)}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Sektör" />
              </SelectTrigger>
              <SelectContent>
                {industryOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Favorites Grid */}
      {filteredFavorites.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Heart className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold">Favori ilan bulunamadı</h3>
            <p className="text-muted-foreground text-center max-w-sm mt-2">
              {searchQuery || industryFilter !== 'all'
                ? 'Arama kriterlerinize uygun favori ilan bulunamadı.'
                : 'Henüz bir ilanı favorilerinize eklemediniz. İlanları keşfedin ve beğendiklerinizi kaydedin.'}
            </p>
            <Link href="/listings" className="mt-4">
              <Button>
                <Search className="mr-2 h-4 w-4" />
                İlanları Keşfet
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredFavorites.map((favorite) => (
            <Card key={favorite.id} className="group">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <Badge variant="secondary">{favorite.listing.industry}</Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleRemoveFavorite(favorite.listing.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <CardTitle className="text-lg line-clamp-2">
                  <Link 
                    href={`/listings/${favorite.listing.slug}`}
                    className="hover:text-primary transition-colors"
                  >
                    {favorite.listing.title}
                  </Link>
                </CardTitle>
                <CardDescription className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {favorite.listing.location}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-baseline gap-2">
                  <DollarSign className="h-5 w-5 text-primary" />
                  <span className="text-2xl font-bold">
                    {favorite.listing.askingPrice?.toLocaleString()}
                  </span>
                </div>

                {favorite.listing.estimatedValue && (
                  <div className="flex items-center gap-2 text-sm">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <span className="text-muted-foreground">Tahmini Değer:</span>
                    <span className="font-medium text-green-600">
                      ${favorite.listing.estimatedValue.toLocaleString()}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>Kaydedilme:</span>
                    <span>{formatDate(favorite.createdAt)}</span>
                  </div>
                </div>

                <Link href={`/listings/${favorite.listing.slug}`}>
                  <Button className="w-full" variant="outline">
                    Detayları Gör
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
