'use client';

import React from 'react';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { HeroSection } from '@/components/landing/HeroSection';
import { InteractiveShowcase } from '@/components/landing/InteractiveShowcase';
import { FeaturesGrid } from '@/components/landing/FeaturesGrid';
import { DualPrintSection } from '@/components/landing/DualPrintSection';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { MobileCompanionSection } from '@/components/landing/MobileCompanionSection';
import { FaqSection } from '@/components/landing/FaqSection';
import { LandingCta } from '@/components/landing/LandingCta';
import { LandingFooter } from '@/components/landing/LandingFooter';

export default function RootPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 selection:bg-blue-600 selection:text-white">
      <LandingNavbar />
      <main className="flex-1">
        <HeroSection />
        <InteractiveShowcase />
        <FeaturesGrid />
        <DualPrintSection />
        <HowItWorks />
        <MobileCompanionSection />
        <FaqSection />
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  );
}
