import CleanCityPage from '@/components/renewal/CleanCityPage';
import { MOSCOW_CLEAN } from '@/lib/renewal/city-clean';

// /moscow — Moscow clean and living (Merlin, Dec 22 2026): exact
// mirror of Moscow Without Renewal — Moskva River bend, Kremlin +
// Red Square, St Basil's, Garden Ring, Tverskaya, Moscow City,
// Ostankino — blue sky, green parks, clean river, traffic moving,
// landmarks lit. Portal to the Without version for contrast.
export default function MoscowRoutePage() {
  return <CleanCityPage city={MOSCOW_CLEAN} />;
}
