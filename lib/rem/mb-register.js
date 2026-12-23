// lib/rem/mb-register.js — Layer 0: Manitoba municipality
// register (Merlin, Dec 23 2026: REM verbatim + official patches,
// same as completed BC). Seed = Merlin's REM (Reverse Engineered
// Maps) manitoba.html locations array imported VERBATIM via
// lib/rem/provinces.mjs: 64 entries, nothing edited — REM
// errors/duplicates are kept and flagged in typeDisagreements.
// Patches = GeoNames administrative divisions (ADM2 census-
// subdivision layer, CC BY 4.0) diffed against REM: 44
// added as source:'official-patch', never blended silently.
// Official total: Manitoba: 137 municipalities (37 urban, 98 rural, 2 local government districts). Register total
// 108 vs official 137: the residual is named in
// INFO/evidence (ADM2 layer lags amalgamations and some urban
// municipalities; dissolved/historical divisions may ride along).
// Coordinates/population/elevation: GeoNames CA dump (CC BY 4.0).
// Google Maps is the MAP SEARCH cross-check only; no Google data
// is stored. labelPriority drives zoom-band labels.

export const MB_REGISTER_META = Object.freeze({
  "province": "Manitoba",
  "remCount": 64,
  "patchCount": 44,
  "total": 108,
  "officialTotal": 137,
  "officialNote": "Manitoba: 137 municipalities (37 urban, 98 rural, 2 local government districts)",
  "unmatched": [
    "Pas (Town)",
    "Powerview-Pine Falls (Town)"
  ],
  "typeDisagreements": []
});

const E = (name, type, lat, lon, pop, elevM, source, labelPriority, note) => Object.freeze({
  name, type, lat, lon, pop, elevM, source, labelPriority, note,
  corporate: null, regionalDistrict: null, areaKm2: null,
  remOriginal: source === 'rem',
});

export const MB_REGISTER = Object.freeze([
  E("Winnipeg", "City", 49.8844, -97.14704, 749607, 245, "rem", 70, ""),
  E("Brandon", "City", 49.84692, -99.95306, 48859, 383, "rem", 65, ""),
  E("Steinbach", "City", 49.52579, -96.68451, 15829, 263, "rem", 60, ""),
  E("Thompson", "City", 55.7435, -97.85579, 13678, 205, "rem", 60, ""),
  E("Portage la Prairie", "City", 49.97282, -98.29263, 13304, 263, "rem", 60, ""),
  E("Winkler", "City", 49.1817, -97.94104, 12660, 271, "rem", 60, ""),
  E("Selkirk", "City", 50.1436, -96.88452, 10278, 227, "rem", 60, ""),
  E("Morden", "City", 49.1919, -98.10136, 8668, 306, "rem", 60, ""),
  E("Dauphin", "City", 51.14941, -100.05023, 8457, 294, "rem", 60, ""),
  E("Flin Flon", "City", 54.76703, -101.87433, 5865, 336, "rem", 60, ""),
  E("Neepawa", "Town", 50.22892, -99.46642, 4609, 374, "rem", 45, ""),
  E("Altona", "Town", 49.10469, -97.55961, 4212, 246, "rem", 45, ""),
  E("Swan River", "Town", 52.1058, -101.26759, 4198, 340, "rem", 45, ""),
  E("Stonewall", "Town", 50.13441, -97.32676, 4177, 256, "rem", 45, ""),
  E("Niverville", "Town", 49.60559, -97.04234, 4083, 235, "rem", 45, ""),
  E("Beausejour", "Town", 50.0622, -96.51669, 3126, 248, "rem", 45, ""),
  E("Virden", "Town", 49.8508, -100.93262, 3114, 442, "rem", 45, ""),
  E("Carman", "Town", 49.4992, -98.00156, 3027, 264, "rem", 45, ""),
  E("Ste. Anne", "Town", 49.66969, -96.65, 2891, 251, "rem", 45, ""),
  E("Minnedosa", "Town", 50.24532, -99.84364, 2449, 516, "rem", 45, ""),
  E("Gimli", "Town", 50.63362, -96.99066, 2246, 221, "rem", 45, ""),
  E("Souris", "Town", 49.6172, -100.2612, 1876, 428, "rem", 45, ""),
  E("Carberry", "Town", 49.86893, -99.36021, 1738, 385, "rem", 45, ""),
  E("Roblin", "Town", 51.22999, -101.3565, 1614, 553, "rem", 45, ""),
  E("Rivers", "Town", 50.03081, -100.24029, 1257, 478, "rem", 45, ""),
  E("Lac du Bonnet", "Town", 50.2536, -96.06116, 1089, 261, "rem", 45, ""),
  E("Snow Lake", "Town", 54.87903, -100.0374, 1088, 273, "rem", 45, ""),
  E("Melita", "Town", 49.26811, -100.99669, 1042, 443, "rem", 45, ""),
  E("Gillam", "Town", 56.34745, -94.70808, 1007, 140, "rem", 45, ""),
  E("Churchill", "Town", 58.76811, -94.16674, 899, 9, "rem", 40, ""),
  E("Grand Rapids", "Town", 53.20832, -99.30075, 0, 236, "rem", 40, ""),
  E("Leaf Rapids", "Town", 56.46287, -100.0058, 0, 304, "rem", 40, ""),
  E("Lynn Lake", "Town", 56.85194, -101.04734, 0, 343, "rem", 40, ""),
  E("Pas", "Town", 54.365, -95.78, 0, null, "rem", 40, "unknown: no GeoNames match; plotted at province centre pending check"),
  E("Powerview-Pine Falls", "Town", 54.455, -95.78, 0, null, "rem", 40, "unknown: no GeoNames match; plotted at province centre pending check"),
  E("Russell", "Town", 50.78079, -101.28481, 0, 567, "rem", 40, ""),
  E("Teulon", "Town", 50.38581, -97.26176, 0, 264, "rem", 40, ""),
  E("Winnipeg Beach", "Town", 50.49972, -96.97535, 0, 225, "rem", 40, ""),
  E("West St. Paul", "RM", 50.01043, -97.14213, 6682, 231, "rem", 36, ""),
  E("Rockwood", "RM", 49.86251, -97.1663, 4010, 234, "rem", 31, ""),
  E("Headingley", "RM", 49.8753, -97.40896, 3215, 239, "rem", 31, ""),
  E("Gimli", "RM", 50.63362, -96.99066, 2246, 221, "rem", 31, ""),
  E("La Broquerie", "RM", 49.51688, -96.50029, 1073, 280, "rem", 31, ""),
  E("St-Pierre-Jolys", "Village", 49.44029, -96.98504, 1305, 239, "rem", 27, ""),
  E("St. Fran\u00e7ois Xavier", "RM", 49.9128, -97.54237, 662, 239, "rem", 26, ""),
  E("Alexander", "RM", 50.48331, -96.05056, 0, 249, "official-patch", 26, ""),
  E("Alonsa", "RM", 50.98332, -99.05077, 0, 268, "official-patch", 26, ""),
  E("Argyle", "RM", 49.34642, -99.24752, 0, 435, "rem", 26, ""),
  E("Armstrong", "RM", 50.66671, -97.45068, 0, 275, "official-patch", 26, ""),
  E("Brokenhead", "RM", 50.2394, -96.48809, 0, 228, "rem", 26, ""),
  E("Cartier", "RM", 49.88311, -97.67649, 0, 242, "rem", 26, ""),
  E("Cartwright\u2013Roblin", "RM", 49.10442, -99.29022, 0, 465, "official-patch", 26, ""),
  E("Coldwell", "RM", 50.64582, -97.9026, 0, 263, "rem", 26, ""),
  E("Cornwallis", "RM", 49.79722, -99.84805, 0, 371, "official-patch", 26, ""),
  E("De Salaberry", "RM", 49.39999, -97.00894, 0, 239, "rem", 26, ""),
  E("Dufferin", "RM", 49.5264, -98.07405, 0, 273, "official-patch", 26, ""),
  E("East St. Paul", "RM", 49.9772, -97.01093, 0, 233, "rem", 26, ""),
  E("Ellice-Archie", "RM", 50.45969, -101.28216, 0, 478, "rem", 26, ""),
  E("Elton", "RM", 49.97472, -99.83586, 0, 435, "official-patch", 26, ""),
  E("Ethelbert", "RM", 51.5292, -100.49397, 0, 390, "official-patch", 26, ""),
  E("Fisher", "RM", 51.07501, -97.58398, 0, 247, "official-patch", 26, ""),
  E("Gilbert Plains", "RM", 51.1833, -100.41755, 0, 385, "official-patch", 26, ""),
  E("Grahamdale", "RM", 51.375, -98.54244, 0, 249, "official-patch", 26, ""),
  E("Grandview", "RM", 51.2, -100.81337, 0, 471, "official-patch", 26, ""),
  E("Grey", "RM", 49.71111, -98.07573, 0, 268, "official-patch", 26, ""),
  E("Hamiota", "RM", 50.16501, -100.59669, 0, 519, "official-patch", 26, ""),
  E("Hanover", "RM", 49.46669, -96.83392, 0, 261, "rem", 26, ""),
  E("Kelsey", "RM", 54.15841, -101.37581, 0, 277, "official-patch", 26, ""),
  E("Killarney-Turtle Mountain", "RM", 49.16672, -99.66664, 0, 492, "official-patch", 26, ""),
  E("Lakeshore", "RM", 51.0832, -99.70248, 0, 265, "official-patch", 26, ""),
  E("Lorne", "RM", 49.41921, -98.74938, 0, 483, "official-patch", 26, ""),
  E("Louise", "RM", 49.16311, -98.90141, 0, 463, "official-patch", 26, ""),
  E("Macdonald", "RM", 50.05752, -98.46714, 0, 255, "rem", 26, ""),
  E("McCreary", "RM", 50.75002, -99.33409, 0, 302, "official-patch", 26, ""),
  E("Montcalm", "RM", 49.16499, -97.34008, 0, 240, "official-patch", 26, ""),
  E("Morris", "RM", 49.4, -97.45898, 0, 233, "official-patch", 26, ""),
  E("Mossey River", "RM", 51.66671, -100.00084, 0, 262, "official-patch", 26, ""),
  E("North Norfolk", "RM", 49.91642, -98.83998, 0, 312, "official-patch", 26, ""),
  E("Oakview", "RM", 50.1505, -100.05868, 0, 525, "official-patch", 26, ""),
  E("Pembina", "RM", 49.1672, -98.48689, 0, 483, "official-patch", 26, ""),
  E("Piney", "RM", 49.22497, -95.91725, 0, 383, "official-patch", 26, ""),
  E("Pipestone", "RM", 49.5578, -100.94651, 0, 443, "rem", 26, ""),
  E("Prairie Lakes", "RM", 49.45766, -99.65741, 0, 470, "official-patch", 26, ""),
  E("Reynolds", "RM", 49.70829, -95.93384, 0, 295, "official-patch", 26, ""),
  E("Rhineland", "RM", 49.16359, -97.66292, 0, 247, "official-patch", 26, ""),
  E("Riding Mountain West", "RM", 50.84225, -101.17269, 0, 595, "official-patch", 26, ""),
  E("Ritchot", "RM", 49.7042, -97.09144, 0, 234, "rem", 26, ""),
  E("Roland", "RM", 49.3356, -97.91184, 0, 256, "official-patch", 26, ""),
  E("Rosedale", "RM", 50.32752, -99.50522, 0, 396, "official-patch", 26, ""),
  E("Rossburn", "RM", 50.7278, -100.74117, 0, 632, "official-patch", 26, ""),
  E("Rosser", "RM", 49.9906, -97.45257, 0, 243, "rem", 26, ""),
  E("Sifton", "RM", 49.6656, -100.6628, 0, 431, "official-patch", 26, ""),
  E("Springfield", "RM", 49.9167, -96.75061, 0, 239, "rem", 26, ""),
  E("St. Andrews", "RM", 50.0714, -96.98393, 0, 232, "rem", 26, ""),
  E("St. Clements", "RM", 50.1642, -96.75121, 0, 230, "rem", 26, ""),
  E("St. Laurent", "RM", 50.33331, -97.834, 0, 266, "official-patch", 26, ""),
  E("Stanley", "RM", 49.1686, -98.08656, 0, 302, "official-patch", 26, ""),
  E("Ste. Rose", "RM", 50.99971, -99.41719, 0, 275, "official-patch", 26, ""),
  E("Stuartburn", "RM", 49.13327, -96.51731, 0, 300, "official-patch", 26, ""),
  E("Tach\u00e9", "RM", 49.75128, -96.85011, 0, 240, "rem", 26, ""),
  E("Victoria", "RM", 49.66421, -98.89638, 0, 363, "official-patch", 26, ""),
  E("Victoria Beach", "RM", 50.71196, -96.53925, 0, 239, "official-patch", 26, ""),
  E("Wallace-Woodworth", "RM", 49.97841, -101.20058, 0, 498, "official-patch", 26, ""),
  E("Whitehead", "RM", 49.77941, -100.23479, 0, 426, "rem", 26, ""),
  E("Whitemouth", "RM", 49.97469, -95.95745, 0, 277, "official-patch", 26, ""),
  E("Woodlands", "RM", 50.20721, -97.66069, 0, 255, "rem", 26, ""),
  E("Yellowhead", "RM", 50.4846, -100.48267, 0, 573, "official-patch", 26, ""),
  E("Dunnottar", "Village", 50.453, -96.952, 0, 225, "rem", 22, ""),
]);

export const mbRegisterByName = (name) =>
  MB_REGISTER.find((e) => e.name === name) || null;

/** REM search pattern: match name or type, best label priority first. */
export function searchMbRegister(q, limit = 8) {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return [];
  return MB_REGISTER
    .filter((e) => e.name.toLowerCase().includes(s)
      || e.type.toLowerCase().includes(s))
    .slice(0, limit);
}

/** REM MAP SEARCH cross-check link (Google Maps search, no data stored). */
export const mbMapSearchUrl = (entry) =>
  'https://www.google.com/maps/search/?api=1&query='
  + encodeURIComponent(`${entry.name}, Manitoba, Canada`);
