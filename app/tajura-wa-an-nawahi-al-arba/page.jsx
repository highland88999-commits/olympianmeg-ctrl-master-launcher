'use client';

// app/tajura-wa-an-nawahi-al-arba/page.jsx — Tajura' wa an Nawahi al Arba true-size world (Master World
// Libya+Egypt+Sudan+Western Sahara, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/tajura-wa-an-nawahi-al-arba.json (build-generated from
// lib/tajura-wa-an-nawahi-al-arba/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function TajuraWaAnNawahiAlArbaPage() {
  return <LazyTrueSizeProvincePage slug="tajura-wa-an-nawahi-al-arba" />;
}
