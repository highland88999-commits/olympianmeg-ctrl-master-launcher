import CityWithoutPage from '@/components/renewal/CityWithoutPage';
import { MOSCOW_WITHOUT } from '@/lib/renewal/city-without';

// /renewal/moscow-without-renewal — Moscow if the Renewal Plan
// never happens (Merlin, Dec 22 2026): exact mirror — Moskva River
// bend, Kremlin + Red Square, Garden Ring, landmarks labelled,
// waste plants too big, streets overrun, timeline TODAY->10,000
// years. Honest labelled simulation.
export default function MoscowWithoutRoutePage() {
  return <CityWithoutPage city={MOSCOW_WITHOUT} />;
}
