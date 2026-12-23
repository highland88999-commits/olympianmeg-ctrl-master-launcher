import CityWithoutPage from '@/components/renewal/CityWithoutPage';
import { LONDON_WITHOUT } from '@/lib/renewal/city-without';

// /renewal/london-without-renewal — London, England if the Renewal
// Plan never happens (Merlin, Dec 22 2026): exact mirror — Thames
// bend, Westminster + London Eye, Hyde Park, Tower Bridge,
// landmarks labelled, waste plants too big, streets overrun,
// timeline TODAY->10,000 years. Honest labelled simulation.
export default function LondonWithoutRoutePage() {
  return <CityWithoutPage city={LONDON_WITHOUT} />;
}
