'use client';

// components/renewal/CleanCityPage.jsx — clean living Moscow /
// London (Merlin, Dec 22 2026): thin wrapper over the shared city
// shell in clean mode. Same mirrored layout as the Without Renewal
// versions, no timeline, compass to the landmarks.

import CityWithoutPage from '@/components/renewal/CityWithoutPage';

export default function CleanCityPage({ city }) {
  return <CityWithoutPage city={city} clean />;
}
