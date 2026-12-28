'use client';

// app/miquelon-langlade/page.jsx — Miquelon-Langlade true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PMML_TRUE_SIZE } from '@/lib/miquelon-langlade/true-size';

export default function MiquelonLangladePage() {
  return <TrueSizeProvincePage data={PMML_TRUE_SIZE} />;
}
