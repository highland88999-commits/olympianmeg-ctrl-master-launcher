'use client';

// app/dadra-and-nagar-haveli-and-daman-and-diu/page.jsx — Dadra and Nagar Haveli and Daman and Diu true-size world (Master World
// Asia Pakistan+India, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/dadra-and-nagar-haveli-and-daman-and-diu.json (build-generated from
// lib/dadra-and-nagar-haveli-and-daman-and-diu/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function DadraAndNagarHaveliAndDamanAndDiuPage() {
  return <LazyTrueSizeProvincePage slug="dadra-and-nagar-haveli-and-daman-and-diu" />;
}
