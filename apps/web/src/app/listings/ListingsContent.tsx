'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/listings/ListingCardSkeleton';
import { ListingFilters } from '@/components/listings/ListingFilters';
import { listingsApi } from '@/lib/api';
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, Building2, AlertCircle } from 'lucide-react';

interface Listing {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  askingPrice: number;
  estimatedValue: number | null;
  industry: string;
  location: string;
  yearFounded: number | null;
  employeeCount: string | null;
  _count: {
    favorites: number;
  };
  isFavorited?: boolean;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const defaultFilters = {
  search: '',
  industry: '',
  location: '',
  minPrice: '',
  maxPrice: '',
  sortBy: 'createdAt:desc',
};

export default function ListingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [listings, setListings] = useState<Listing[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    industry: searchParams.get('industry') || '',
    location: searchParams.get('location') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sortBy: searchParams.get('sortBy') || 'createdAt:desc',
  });

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string> = {
        page: searchParams.get('page') || '1',
        limit: '12',
      };

      if (filters.search) params.search = filters.search;
      if (filters.industry) params.industry = filters.industry;
      if (filters.location) params.location = filters.location;
      if (filters.minPrice) params.minPrice = filters.minPrice;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;
      if (filters.sortBy) {
        const [sortBy, sortOrder] = filters.sortBy.split(':');
        params.sortBy = sortBy;
        params.sortOrder = sortOrder;
      }

      const data = await listingsApi.getAll(params);
      setListings(data.listings);
      setPagination(data.pagination);
    } catch (err) {
      setError('İlanlar yüklenirken bir hata oluştu. Lütfen tekrar deneyin.');
      console.error('Failed to fetch listings:', err);
    } finally {
      setLoading(false);
    }
  }, [searchParams, filters]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const updateUrl = useCallback((newFilters: typeof filters, page: string = '1') => {
    const params = new URLSearchParams();

    if (newFilters.search) params.set('search', newFilters.search);
    if (newFilters.industry) params.set('industry', newFilters.industry);
    if (newFilters.location) params.set('location', newFilters.location);
    if (newFilters.minPrice) params.set('minPrice', newFilters.minPrice);
    if (newFilters.maxPrice) params.set('maxPrice', newFilters.maxPrice);
    if (newFilters.sortBy) params.set('sortBy', newFilters.sortBy);
    if (page !== '1') params.set('page', page);

    router.push(`/listings?${params.toString()}`);
  }, [router]);

  const handleFilterChange = (newFilters: typeof filters) => {
    setFilters(newFilters);
    updateUrl(newFilters, '1');
  };

  const handleResetFilters = () => {
    setFilters(defaultFilters);
    router.push('/listings');
  };

  const handlePageChange = (page: number) => {
    updateUrl(filters, page.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeFilterCount = [
    filters.search,
    filters.industry,
    filters.location,
    filters.minPrice,
    filters.maxPrice,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-muted/30">
        <div className="container py-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Building2 className="h-8 w-8 text-primary" />
                Şirket Pazarı
              </h1>
              <p className="text-muted-foreground mt-1">
                Satışa hazır şirketleri keşfedin ve yatırım fırsatlarını değerlendirin
              </p>
            </div>

            {/* Search Bar */}
            <div className="flex gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Şirket ara..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange({ ...filters, search: e.target.value })}
                  className="pl-10"
                />
              </div>
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger>
                  <Button variant="outline" className="lg:hidden">
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    Filtreler
                    {activeFilterCount > 0 && (
                      <Badge variant="secondary" className="ml-2">
                        {activeFilterCount}
                      </Badge>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80">
                  <div className="py-4">
                    <h2 className="text-lg font-semibold mb-4">Filtreler</h2>
                    <ListingFilters
                      filters={filters}
                      onFilterChange={handleFilterChange}
                      onReset={handleResetFilters}
                    />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-8">
        <div className="flex gap-8">
          {/* Sidebar Filters - Desktop */}
          <aside className="hidden lg:block w-72 flex-shrink-0">
            <div className="sticky top-24">
              <h2 className="text-lg font-semibold mb-4">Filtreler</h2>
              <ListingFilters
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleResetFilters}
              />
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0">
            {/* Results Info */}
            <div className="flex items-center justify-between mb-6">
              <p className="text-muted-foreground">
                {loading ? (
                  'Yükleniyor...'
                ) : (
                  <>
                    <span className="font-semibold text-foreground">
                      {pagination?.total || 0}
                    </span>{' '}
                    şirket bulundu
                  </>
                )}
              </p>
              {activeFilterCount > 0 && (
                <Button variant="ghost" size="sm" onClick={handleResetFilters}>
                  Filtreleri Temizle
                </Button>
              )}
            </div>

            {/* Error State */}
            {error && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                  <AlertCircle className="h-8 w-8 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Bir Hata Oluştu</h3>
                <p className="text-muted-foreground max-w-md mb-4">{error}</p>
                <Button onClick={fetchListings}>Tekrar Dene</Button>
              </div>
            )}

            {/* Loading State */}
            {loading && !error && (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <ListingCardSkeleton key={i} />
                ))}
              </div>
            )}

            {/* Empty State */}
            {!loading && !error && listings.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                  <Search className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Sonuç Bulunamadı</h3>
                <p className="text-muted-foreground max-w-md mb-4">
                  Arama kriterlerinize uygun şirket bulunamadı. Filtrelerinizi değiştirmeyi deneyin.
                </p>
                <Button onClick={handleResetFilters}>Filtreleri Temizle</Button>
              </div>
            )}

            {/* Listings Grid */}
            {!loading && !error && listings.length > 0 && (
              <>
                <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {listings.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>

                {/* Pagination */}
                {pagination && pagination.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-12">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page === 1}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Önceki
                    </Button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                        .filter((page) => {
                          const current = pagination.page;
                          return (
                            page === 1 ||
                            page === pagination.totalPages ||
                            Math.abs(page - current) <= 1
                          );
                        })
                        .map((page, index, array) => (
                          <div key={page} className="flex items-center">
                            {index > 0 && array[index - 1] !== page - 1 && (
                              <span className="px-2 text-muted-foreground">...</span>
                            )}
                            <Button
                              variant={pagination.page === page ? 'default' : 'ghost'}
                              size="sm"
                              onClick={() => handlePageChange(page)}
                              className="min-w-[40px]"
                            >
                              {page}
                            </Button>
                          </div>
                        ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={pagination.page === pagination.totalPages}
                    >
                      Sonraki
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
