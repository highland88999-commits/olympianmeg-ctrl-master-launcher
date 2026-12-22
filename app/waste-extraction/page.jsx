import RenewalWorldPage from '@/components/renewal/RenewalWorldPage';
import { FEEDS } from './feeds';

// /waste-extraction — legacy holoframe viewport converted (Merlin,
// Dec 22): fullscreen 3D land/water extraction world, Skyscraper
// ControlsCore template. The old boxed signal frame + rectangle
// control deck are gone; its ambient feeds live on in the INFO orb.
// The world itself does the real job now: extract, sort, recover,
// compress, freight to Mordor — nothing unsorted is ever melted.
const extraInfo = (
  <>
    <p style={{ margin: '6px 0' }}>
      <strong>Signal feeds preserved:</strong> the old page was an ambient viewport —
      every frame drawn on-device in real time, no video files, no streams. Its four
      procedural feeds are kept on record here; the extraction terraces, skimmer
      fleet, sorting lines and compression yard around you are the working system.
    </p>
    <ul style={{ margin: '4px 0', paddingLeft: 18 }}>
      {FEEDS.map((feed) => (
        <li key={feed.id}><strong>{feed.name}:</strong> {feed.desc}</li>
      ))}
    </ul>
  </>
);

export default function WasteExtractionPage() {
  return (
    <RenewalWorldPage
      slug="waste-extraction"
      titleOverride="5 · WASTE EXTRACTION"
      extraInfo={extraInfo}
      hideModule
    />
  );
}
