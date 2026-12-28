'use client';

// app/essequibo-islands-west-demerara/page.jsx — Essequibo Islands-West Demerara true-size world (Master World
// Venezuela+Guyana+Suriname+French Guiana, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GYES_TRUE_SIZE } from '@/lib/essequibo-islands-west-demerara/true-size';

export default function EssequiboIslandsWestDemeraraPage() {
  return <TrueSizeProvincePage data={GYES_TRUE_SIZE} />;
}
