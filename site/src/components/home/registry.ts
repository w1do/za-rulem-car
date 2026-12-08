import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import type { HomeSectionKind } from '@/lib/cms/collections';
import HeroSection from './HeroSection.astro';
import ServicesSection from './ServicesSection.astro';
import CitiesSection from './CitiesSection.astro';
import FaqSection from './FaqSection.astro';
import CtaSection from './CtaSection.astro';
import PartnersSection from './PartnersSection.astro';
import CasesSection from './CasesSection.astro';
import BlogSection from './BlogSection.astro';
import ReviewsSection from './ReviewsSection.astro';
import StubSection from './StubSection.astro';

/** Реестр секций главной: тип секции из CMS → компонент. */
export const homeSectionComponents: Readonly<Record<HomeSectionKind, AstroComponentFactory>> = {
  hero: HeroSection,
  services: ServicesSection,
  cities: CitiesSection,
  partners: PartnersSection,
  cases: CasesSection,
  blog: BlogSection,
  faq: FaqSection,
  how_it_works: StubSection,
  why_us: StubSection,
  reviews: ReviewsSection,
  numbers: StubSection,
  safety: StubSection,
  road_help: StubSection,
  cta: CtaSection,
  footer_cta: CtaSection,
};

export function getHomeSectionComponent(kind: string): AstroComponentFactory | null {
  return Object.hasOwn(homeSectionComponents, kind)
    ? homeSectionComponents[kind as HomeSectionKind]
    : null;
}
