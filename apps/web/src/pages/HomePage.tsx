import { HomeHero } from '../features/home/HomeHero';
import { Faq, FinalCta, FreeAndPaid, TeachBand, WhyMeridian } from '../features/home/HomeSections';
import { HowItWorks } from '../features/home/HowItWorks';
import { usePageTitle } from '../lib/usePageTitle';

/**
 * The public home page. One job: help a first-time visitor decide to start learning.
 * Each section answers the next question they have; the course catalogue itself lives on the
 * Courses page (one place, linked from the menu), so it isn't repeated here.
 *   1. Hero: what is this, and what do I do next?
 *   2. How it works: learn, practise, prove.
 *   3. Why Meridian: the tools that help you learn.
 *   4. Pricing: what is free, what costs money, and how paying works.
 *   5. Teach: the other side of the platform.
 *   6. FAQ, then one last invitation to start.
 */
export function HomePage() {
  usePageTitle();
  return (
    <>
      <HomeHero />
      <HowItWorks />
      <WhyMeridian />
      <FreeAndPaid />
      <TeachBand />
      <Faq />
      <FinalCta />
    </>
  );
}
