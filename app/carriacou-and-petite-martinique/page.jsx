'use client';

// app/carriacou-and-petite-martinique/page.jsx — Carriacou and Petite Martinique true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GDCAP_TRUE_SIZE } from '@/lib/carriacou-and-petite-martinique/true-size';

export default function CarriacouAndPetiteMartiniquePage() {
  return <TrueSizeProvincePage data={GDCAP_TRUE_SIZE} />;
}
