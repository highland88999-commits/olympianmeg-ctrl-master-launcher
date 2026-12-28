'use client';

// app/south-caicos-and-east-caicos/page.jsx — South Caicos and East Caicos true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { TCSCA_TRUE_SIZE } from '@/lib/south-caicos-and-east-caicos/true-size';

export default function SouthCaicosAndEastCaicosPage() {
  return <TrueSizeProvincePage data={TCSCA_TRUE_SIZE} />;
}
