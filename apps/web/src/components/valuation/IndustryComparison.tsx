'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Building2 } from 'lucide-react';

interface IndustryData {
  industry: string;
  low: number;
  median: number;
  high: number;
  isSelected: boolean;
}

interface IndustryComparisonProps {
  data: IndustryData[];
  selectedIndustry: string;
}

export function IndustryComparison({ data, selectedIndustry }: IndustryComparisonProps) {
  const formatCurrency = (value: number) => {
    return `$${value.toFixed(1)}x`;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border rounded-lg p-3 shadow-lg">
          <p className="font-semibold mb-2">{label}</p>
          <div className="space-y-1 text-sm">
            <p className="text-green-600">
              Yüksek: {formatCurrency(payload[2].value)}
            </p>
            <p className="text-blue-600">
              Medyan: {formatCurrency(payload[1].value)}
            </p>
            <p className="text-gray-500">
              Düşük: {formatCurrency(payload[0].value)}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  const selectedData = data.find(d => d.industry === selectedIndustry);
  const sortedData = [...data].sort((a, b) => b.median - a.median);

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            <CardTitle>Sektör Karşılaştırması</CardTitle>
          </div>
          {selectedData && (
            <Badge variant="default" className="bg-primary/10 text-primary border-primary/20">
              {selectedIndustry}: {selectedData.median.toFixed(1)}x
            </Badge>
          )}
        </div>
        <CardDescription>
          Farklı sektörler için gelir çarpanlarının karşılaştırması
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Chart */}
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={sortedData}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="industry"
                angle={-45}
                textAnchor="end"
                height={80}
                tick={{ fontSize: 12 }}
                interval={0}
              />
              <YAxis
                tickFormatter={(value) => `${value}x`}
                label={{ value: 'Çarpan', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                y={selectedData?.median || 0}
                stroke="#10b981"
                strokeDasharray="3 3"
                label={{
                  value: 'Siz',
                  fill: '#10b981',
                  position: 'insideTopRight',
                }}
              />
              <Bar dataKey="low" name="Düşük" fill="#6b7280" radius={[4, 4, 0, 0]}>
                {sortedData.map((entry, index) => (
                  <Cell
                    key={`cell-low-${index}`}
                    fill={entry.isSelected ? '#cbd5e1' : '#e5e7eb'}
                  />
                ))}
              </Bar>
              <Bar dataKey="median" name="Medyan" radius={[4, 4, 0, 0]}>
                {sortedData.map((entry, index) => (
                  <Cell
                    key={`cell-median-${index}`}
                    fill={entry.isSelected ? '#3b82f6' : '#9ca3af'}
                  />
                ))}
              </Bar>
              <Bar dataKey="high" name="Yüksek" radius={[4, 4, 0, 0]}>
                {sortedData.map((entry, index) => (
                  <Cell
                    key={`cell-high-${index}`}
                    fill={entry.isSelected ? '#10b981' : '#d1d5db'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap justify-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-gray-300" />
            <span className="text-muted-foreground">Düşük (P25)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-gray-400" />
            <span className="text-muted-foreground">Medyan (P50)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-gray-300" />
            <span className="text-muted-foreground">Yüksek (P75)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-primary" />
            <span className="font-medium">Seçili Sektörünüz</span>
          </div>
        </div>

        {/* Selected Industry Info */}
        {selectedData && (
          <div className="bg-primary/5 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h4 className="font-semibold">{selectedIndustry} Sektörü Analizi</h4>
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-white/50 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Düşük</p>
                <p className="text-lg font-semibold text-gray-600">{selectedData.low.toFixed(1)}x</p>
              </div>
              <div className="bg-primary/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Medyan</p>
                <p className="text-lg font-semibold text-primary">{selectedData.median.toFixed(1)}x</p>
              </div>
              <div className="bg-white/50 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Yüksek</p>
                <p className="text-lg font-semibold text-green-600">{selectedData.high.toFixed(1)}x</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
