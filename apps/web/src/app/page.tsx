import { Hero } from '@/components/sections/Hero';
import { HowItWorks } from '@/components/sections/HowItWorks';
import { FeaturedListings } from '@/components/sections/FeaturedListings';

export default function HomePage() {
  return (
    <main>
      <Hero />
      <HowItWorks />
      <FeaturedListings />
    </main>
  );
}
