'use client';

// app/ciudad-de-buenos-aires/page.jsx — Ciudad de Buenos Aires true-size world (Master World
// Argentina, Dec 27 2026, all provinces):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ARC_TRUE_SIZE } from '@/lib/ciudad-de-buenos-aires/true-size';

export default function CiudadDeBuenosAiresPage() {
  return <TrueSizeProvincePage data={ARC_TRUE_SIZE} />;
}
