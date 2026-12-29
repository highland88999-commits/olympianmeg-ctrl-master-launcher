// lib/backpack/materials-orb.js
// MATERIALS MINIMIZED INTO AN ORB (Merlin, Dec 28 2026 late):
// "in the backpack, make the materials in backpack section
// minimized into an orb by default. Clicking the orb expands
// the materials user has and clicking the orb again minimizes
// the list back into the orb?"
//
// ONE law for both backpack surfaces (the realm HUD panel and
// the profile backpack section): the Materials group starts
// minimized — just its orb, label and count — and the orb
// toggles the full list open and shut. Nothing about the
// materials themselves changes; only whether the list shows.

/** The Materials list starts minimized into its orb, always. */
export const MATERIALS_DEFAULT_EXPANDED = false;

/** One tap on the orb flips the list; the next tap flips it back. */
export function toggleMaterialsExpanded(expanded) {
  return !expanded;
}

/**
 * What the minimized orb says: how many kinds of material the
 * user holds and how many pieces in total. Junk-safe — a
 * missing list or a broken qty reads as zero, never NaN.
 */
export function materialsSummary(items) {
  const list = Array.isArray(items) ? items : [];
  let total = 0;
  for (const it of list) {
    const qty = Math.floor(Number(it && it.qty));
    if (Number.isFinite(qty) && qty > 0) total += qty;
  }
  return { kinds: list.length, total };
}

/**
 * Searching the pack (or picking the Resources chip) is the user
 * asking to SEE their materials, so the list opens for them —
 * they can still tap the orb to minimize it again. With no
 * search and no Resources pick, the default stands: minimized.
 */
export function materialsAutoExpand({ query = '', category = 'all' } = {}) {
  return String(query || '').trim().length > 0 || category === 'resources';
}
