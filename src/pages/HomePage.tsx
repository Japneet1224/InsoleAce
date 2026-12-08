import {
  CtaBanner,
  FitRoute,
  HeroStage,
  LayerAnatomy,
  MakersStory,
  SoleMateShowcase,
} from '../components/home';
import { PageLayout } from '../components/layout';
import { HOME_META } from '../data';

export function HomePage() {
  return (
    <PageLayout title={HOME_META.title} description={HOME_META.description}>
      {/* 1 — Cinematic hero with animated layer anatomy */}
      <HeroStage />

      {/* 2 — HOW SUPPORT COMES TOGETHER + EVA vs MCR material cards */}
      <LayerAnatomy />

      {/* 3 — EVA & MCR product showcase with size picker and add-to-cart */}
      <SoleMateShowcase />

      {/* 4 — FIND YOUR NEXT STEP — fit route selector */}
      <FitRoute />

      {/* 5 — HANDMADE IN MEERUT — craft story */}
      <MakersStory />

      {/* 6 — READY FOR YOUR NEXT STEP? — closing CTA */}
      <CtaBanner />
    </PageLayout>
  );
}
export default HomePage;
