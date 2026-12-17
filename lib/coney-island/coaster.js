// lib/coney-island/coaster.js — Cyclone ride session (Merlin,
// Dec 16 2026): mechanics good, 3 laps per ride, then the train
// brakes into the station and the rider steps off. Pure helpers.
export const COASTER_LAPS_PER_RIDE = 3;
/** Lap (1-based) + finished flag from total laps travelled. */
export function coasterLapState(lapsTravelled) {
  const done = Math.max(0, lapsTravelled);
  return {
    lap: Math.min(COASTER_LAPS_PER_RIDE, Math.floor(done) + 1),
    finished: done >= COASTER_LAPS_PER_RIDE,
  };
}
/** Honest speed readout: track units are metres, curve param speed
 *  scaled by approximate lap length. Returns whole km/h. */
export function coasterSpeedKmh(paramSpeed, lapLengthM = 210) {
  return Math.round(paramSpeed * lapLengthM * 3.6);
}
export const COASTER_WRAPS = Object.freeze([
  { id: 'cyclone-seat', surface: 'Coaster seat + lap bar (rider view)', file: 'cyclone-seat.jpg' },
  { id: 'cyclone-train-nose', surface: 'Train nose / front car', file: 'cyclone-train-nose.jpg' },
  { id: 'cyclone-station', surface: 'Station platform + brake run', file: 'cyclone-station.jpg' },
  { id: 'cyclone-lattice-upgrade', surface: 'Wooden lattice upgrade', file: 'cyclone-lattice-upgrade.jpg' },
  { id: 'cyclone-rails', surface: 'Steel rails + ties', file: 'cyclone-rails.jpg' },
  { id: 'cyclone-sign-upgrade', surface: 'CYCLONE sign upgrade', file: 'cyclone-sign-upgrade.jpg' },
  { id: 'park-skyline', surface: 'Park skyline / horizon dressing', file: 'park-skyline.jpg' },
  { id: 'park-letter-title', surface: 'CONEY ISLAND letter wrap', file: 'park-letter-title.jpg' },
].map((w) => Object.freeze({ ...w, path: `/textures/coney-island/${w.file}`, width: 1024, height: 512 })));
