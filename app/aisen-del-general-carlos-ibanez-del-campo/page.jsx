'use client';

// app/aisen-del-general-carlos-ibanez-del-campo/page.jsx — Aisén del General Carlos Ibáñez del Campo true-size world (Master World
// Paraguay+Uruguay+Chile, Dec 27 2026, all units):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CLAI_TRUE_SIZE } from '@/lib/aisen-del-general-carlos-ibanez-del-campo/true-size';

export default function AisenDelGeneralCarlosIbanezDelCampoPage() {
  return <TrueSizeProvincePage data={CLAI_TRUE_SIZE} />;
}
