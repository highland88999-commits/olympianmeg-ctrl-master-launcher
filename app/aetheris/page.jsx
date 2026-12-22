import RenewalWorldPage from '@/components/renewal/RenewalWorldPage';
import { PLAN_SECTIONS } from './plan-data';
import { SWAP_STAGES, UNIT_ID } from './simulation';

// /aetheris — legacy ARGUS page converted (Merlin, Dec 22): the rest
// of the Renewal list follows Mordor into fullscreen 3D. This route
// carried parts 1 + 3 (Air Purifier header, business-plan tab,
// UNIT_07 console tab), so it opens the part 1 purifier world and
// preserves the whole business plan + console record in the INFO
// orb. Part 3 keeps its own world at /renewal/aetheris-business.
const extraInfo = (
  <>
    <p style={{ margin: '6px 0' }}>
      <strong>Aetheris business plan (part 3), preserved:</strong> the old page paired
      this plan with an interactive simulation console for a fictional UNIT_07
      ({UNIT_ID}) — simulated unit, no real tower; readings are generated locally.
      The ET-GAP-700 is a design, not a deployed product. Part 3 as its own world:{' '}
      <a href="/renewal/aetheris-business" style={{ color: '#fbbf24' }}>
        /renewal/aetheris-business
      </a>
      .
    </p>
    {PLAN_SECTIONS.map((section) => (
      <div key={section.id}>
        <p style={{ margin: '8px 0 2px' }}>
          <strong>{section.title}</strong> — {section.tagline}
        </p>
        {section.blocks.map((block) => (
          <p key={block.slice(0, 32)} style={{ margin: '4px 0' }}>{block}</p>
        ))}
        <ul style={{ margin: '4px 0', paddingLeft: 18 }}>
          {section.facts.map((fact) => (
            <li key={fact.label}><strong>{fact.label}:</strong> {fact.value}</li>
          ))}
        </ul>
      </div>
    ))}
    <p style={{ margin: '8px 0 2px' }}><strong>UNIT_07 filter-swap cycle:</strong></p>
    <ul style={{ margin: '4px 0', paddingLeft: 18 }}>
      {SWAP_STAGES.map((stage, i) => (
        <li key={stage.id}>Stage {i + 1}/{SWAP_STAGES.length}: {stage.label}</li>
      ))}
    </ul>
  </>
);

export default function AetherisPage() {
  return (
    <RenewalWorldPage
      slug="air-purifiers"
      titleOverride="1 · AIR PURIFIERS"
      extraInfo={extraInfo}
      hideModule
    />
  );
}
