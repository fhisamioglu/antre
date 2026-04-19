import { Hero } from '@/components/sections/Hero';
import { HowItWorks } from '@/components/sections/HowItWorks';
import { FeaturedListings } from '@/components/sections/FeaturedListings';
import { StatsSection } from '@/components/sections/StatsSection';

export default function LandingPage() {
  return (
    <main>
      <Hero />
      <StatsSection />
      <HowItWorks />
      <FeaturedListings />
    </main>
  );
}