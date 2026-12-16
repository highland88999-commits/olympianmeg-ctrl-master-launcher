// Respawn-distance law (Merlin Dec 15 2026): killed creature
// respawns random in map, NEVER within 100 m of user. If map
// cannot offer 100 m right now, return null — stay vanished
// until user moves far enough.
export const RESPAWN_MIN_USER_DIST_M = 100;
export function randomRespawnPoint({ player, bounds, rand = Math.random, tries = 64, minDist = RESPAWN_MIN_USER_DIST_M }) {
  for (let i = 0; i < tries; i += 1) {
    const x = bounds.minX + rand() * (bounds.maxX - bounds.minX);
    const z = bounds.minZ + rand() * (bounds.maxZ - bounds.minZ);
    if (Math.hypot(x - player.x, z - player.z) >= minDist) return { x, z };
  }
  // corners are the farthest candidates
  const corners = [
    { x: bounds.minX, z: bounds.minZ }, { x: bounds.minX, z: bounds.maxZ },
    { x: bounds.maxX, z: bounds.minZ }, { x: bounds.maxX, z: bounds.maxZ },
  ].filter((c) => Math.hypot(c.x - player.x, c.z - player.z) >= minDist);
  return corners.length ? corners[Math.floor(rand() * corners.length)] : null;
}
