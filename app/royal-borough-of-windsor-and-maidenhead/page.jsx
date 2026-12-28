'use client';

// app/royal-borough-of-windsor-and-maidenhead/page.jsx — Royal Borough of Windsor and Maidenhead true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBRBO_TRUE_SIZE } from '@/lib/royal-borough-of-windsor-and-maidenhead/true-size';

export default function RoyalBoroughOfWindsorAndMaidenheadPage() {
  return <TrueSizeProvincePage data={GBRBO_TRUE_SIZE} />;
}
