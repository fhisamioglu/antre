'use client';

import { Suspense } from 'react';
import ListingsContent from './ListingsContent';

export default function ListingsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background">
        <div className="border-b bg-muted/30">
          <div className="container py-8">
            <div className="animate-pulse">
              <div className="h-10 w-64 bg-muted rounded mb-2" />
              <div className="h-4 w-96 bg-muted rounded" />
            </div>
          </div>
        </div>
        <div className="container py-8">
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-80 bg-muted rounded-lg animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    }>
      <ListingsContent />
    </Suspense>
  );
}
