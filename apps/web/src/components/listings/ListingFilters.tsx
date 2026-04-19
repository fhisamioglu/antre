'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Search, SlidersHorizontal, X, Building2, MapPin, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FilterState {
  search: string;
  industry: string;
  location: string;
  minPrice: string;
  maxPrice: string;
  sortBy: string;
}

interface ListingFiltersProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onReset: () => void;
  className?: string;
  isOpen?: boolean;
  onToggle?: () => void;
}

const industries = [
  { value: '', label: 'Tümü' },
  { value: 'Yazılım', label: 'Yazılım & Teknoloji' },
  { value: 'E-ticaret', label: 'E-ticaret' },
  { value: 'SaaS', label: 'SaaS' },
  { value: 'Mobil Uygulama', label: 'Mobil Uygulama' },
  { value: 'Marketplace', label: 'Marketplace' },
  { value: 'Fintech', label: 'Fintech' },
  { value: 'Sağlık', label: 'Sağlık & Wellness' },
  { value: 'Eğitim', label: 'Eğitim & E-learning' },
  { value: 'Oyun', label: 'Oyun' },
  { value: 'Diğer', label: 'Diğer' },
];

const sortOptions = [
  { value: 'createdAt:desc', label: 'En Yeni' },
  { value: 'createdAt:asc', label: 'En Eski' },
  { value: 'askingPrice:asc', label: 'Fiyat (Düşükten Yükseğe)' },
  { value: 'askingPrice:desc', label: 'Fiyat (Yüksekten Düşüğe)' },
];

const locations = [
  { value: '', label: 'Tümü' },
  { value: 'İstanbul', label: 'İstanbul' },
  { value: 'Ankara', label: 'Ankara' },
  { value: 'İzmir', label: 'İzmir' },
  { value: 'Bursa', label: 'Bursa' },
  { value: 'Antalya', label: 'Antalya' },
  { value: 'Remote', label: 'Uzaktan' },
  { value: 'Diğer', label: 'Diğer' },
];

export function ListingFilters({
  filters,
  onFilterChange,
  onReset,
  className,
  isOpen = false,
  onToggle,
}: ListingFiltersProps) {
  const [localFilters, setLocalFilters] = useState<FilterState>(filters);

  const handleChange = (key: keyof FilterState, value: string) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    onFilterChange(newFilters);
  };

  const hasActiveFilters =
    filters.search ||
    filters.industry ||
    filters.location ||
    filters.minPrice ||
    filters.maxPrice;

  const activeFilterCount = [
    filters.search,
    filters.industry,
    filters.location,
    filters.minPrice,
    filters.maxPrice,
  ].filter(Boolean).length;

  return (
    <div className={className}>
      {/* Mobile Toggle */}
      {onToggle && (
        <div className="lg:hidden mb-4">
          <Button
            variant="outline"
            className="w-full justify-between"
            onClick={onToggle}
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              Filtreler
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFilterCount}
                </Badge>
              )}
            </span>
          </Button>
        </div>
      )}

      <div
        className={cn(
          "space-y-6",
          isOpen ? "block" : "hidden lg:block"
        )}
      >
        {/* Search */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Search className="h-4 w-4 text-muted-foreground" />
            Arama
          </Label>
          <div className="relative">
            <Input
              placeholder="Şirket ara..."
              value={localFilters.search}
              onChange={(e) => handleChange('search', e.target.value)}
              className="pr-8"
            />
            {localFilters.search && (
              <button
                onClick={() => handleChange('search', '')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Industry */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            Sektör
          </Label>
          <div className="flex flex-wrap gap-2">
            {industries.map((ind) => (
              <button
                key={ind.value}
                onClick={() => handleChange('industry', ind.value)}
                className={cn(
                  "px-3 py-1.5 text-sm rounded-full border transition-all",
                  localFilters.industry === ind.value
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background hover:bg-muted border-border"
                )}
              >
                {ind.label}
              </button>
            ))}
          </div>
        </div>

        {/* Location */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            Konum
          </Label>
          <div className="flex flex-wrap gap-2">
            {locations.map((loc) => (
              <button
                key={loc.value}
                onClick={() => handleChange('location', loc.value)}
                className={cn(
                  "px-3 py-1.5 text-sm rounded-full border transition-all",
                  localFilters.location === loc.value
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background hover:bg-muted border-border"
                )}
              >
                {loc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Price Range */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            Fiyat Aralığı (USD)
          </Label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              placeholder="Min"
              value={localFilters.minPrice}
              onChange={(e) => handleChange('minPrice', e.target.value)}
              className="flex-1"
            />
            <span className="text-muted-foreground">-</span>
            <Input
              type="number"
              placeholder="Max"
              value={localFilters.maxPrice}
              onChange={(e) => handleChange('maxPrice', e.target.value)}
              className="flex-1"
            />
          </div>
        </div>

        {/* Sort */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Sıralama</Label>
          <div className="flex flex-wrap gap-2">
            {sortOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => handleChange('sortBy', opt.value)}
                className={cn(
                  "px-3 py-1.5 text-sm rounded-full border transition-all",
                  localFilters.sortBy === opt.value
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background hover:bg-muted border-border"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reset */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            className="w-full"
            onClick={onReset}
          >
            <X className="h-4 w-4 mr-2" />
            Filtreleri Temizle
          </Button>
        )}
      </div>
    </div>
  );
}
