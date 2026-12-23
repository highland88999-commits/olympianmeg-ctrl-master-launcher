import CleanCityPage from '@/components/renewal/CleanCityPage';
import { LONDON_CLEAN } from '@/lib/renewal/city-clean';

// /london — London, England clean and living (Merlin, Dec 22
// 2026): exact mirror of London Without Renewal — Thames bend,
// Westminster + Big Ben, London Eye turning, Hyde Park, Trafalgar
// Square, St Paul's, Shard, Gherkin, Tower Bridge — blue sky,
// green parks, clean river, traffic moving, landmarks lit. Portal
// to the Without version for contrast.
export default function LondonRoutePage() {
  return <CleanCityPage city={LONDON_CLEAN} />;
}
