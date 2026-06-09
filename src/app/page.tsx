import { HeroSectionV3 } from '@/components/landing/hero-v3'
import { ProblemSectionV3 } from '@/components/landing/problem-v3'
import { ProgressionSectionV3 } from '@/components/landing/progression-v3'
import { BrainSectionV3 } from '@/components/landing/brain-v3'
import { FinalCTAV3 } from '@/components/landing/final-cta-v3'

export default function Home() {
  return (
    <div className="flex flex-col bg-matte-black selection:bg-forest-green/30 selection:text-white">
      <main>
        <HeroSectionV3 />
        <ProblemSectionV3 />
        <ProgressionSectionV3 />
        <BrainSectionV3 />
        <FinalCTAV3 />
      </main>
    </div>
  )
}
