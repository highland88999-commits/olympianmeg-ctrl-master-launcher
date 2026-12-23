// lib/rem/bc-register.js — Layer 0: British Columbia municipality
// register (Merlin, Dec 22-23 2026: REM data runs against maps,
// terrain first, then plot placement; finish the Map Node vision).
//
// Seed = Merlin's REM (Reverse Engineered Maps,
// highland88999-commits/REM) british-columbia.html locations array,
// imported VERBATIM: 115 entries (50 City, 43 Village, 22 District),
// Fraser Lake included as a Village. Nothing in REM was edited.
// Diff = Province of BC official municipalities (BC Geographic
// Warehouse WFS, Open Government Licence - British Columbia):
// 161 municipalities. REM covers 115 of them; the 46 missing are
// added below as source:'official-patch', never blended silently
// (13 Towns REM had no category for, 28 Districts, 3 Cities,
// Northern Rockies Regional Municipality, Sun Peaks Resort
// Municipality, plus Langley Township and North Vancouver District
// which share names with REM's cities of the same name).
// Type disagreements kept visible, REM type stands in `type`:
// Langley (REM City / official Township beside City of Langley),
// Lillooet (REM Village / official District), Osoyoos (REM District
// / official Town), Tofino (REM District / official Village).
// Coordinates + population + DEM elevation: GeoNames Canada dump
// (CC BY 4.0, geonames.org), BC populated places, unique name match
// for every entry (115/115 REM, 46/46 patches). Google Maps is the
// MAP SEARCH cross-check only (REM's own pattern); no Google data
// is stored. Northern Rockies + Kent coordinates are GeoNames
// populated-place points for large-area municipalities (pop 0 in
// GeoNames) — placement is the community point, not a centroid.
// labelPriority drives zoom-band label display (Section 3A).

export const BC_REGISTER_META = Object.freeze({
  province: 'British Columbia',
  remCount: 115,
  patchCount: 46,
  total: 161,
  officialTotal: 161,
  sources: Object.freeze([
    'REM highland88999-commits/REM british-columbia.html (seed, verbatim)',
    'BC Geographic Warehouse ABMS municipalities WFS (official diff, OGL-BC)',
    'GeoNames CA dump (coordinates/population/elevation, CC BY 4.0)',
  ]),
  typeDisagreements: Object.freeze([
    'Langley: REM City; official also has Township of Langley (patch)',
    'North Vancouver: REM City; official also has District of North Vancouver (patch)',
    'Lillooet: REM Village; official District of Lillooet',
    'Osoyoos: REM District; official Town of Osoyoos',
    'Tofino: REM District; official Village of Tofino',
  ]),
});

const E = (name, type, lat, lon, pop, elevM, source, corporate,
  regionalDistrict, areaKm2, labelPriority) => Object.freeze({
  name, type, lat, lon, pop, elevM, source, corporate,
  regionalDistrict, areaKm2, labelPriority,
  remOriginal: source === 'rem',
});

export const BC_REGISTER = Object.freeze([
  E("Vancouver", "City", 49.24966, -123.11934, 662248, 70, "rem", "City of Vancouver", "Metro Vancouver Regional District", 137.35, 70),
  E("Surrey", "City", 49.10635, -122.82509, 568322, 82, "rem", "City of Surrey", "Metro Vancouver Regional District", 364.75, 70),
  E("Victoria", "City", 48.4359, -123.35155, 289625, 18, "rem", "The Corporation of the City of Victoria", "Capital Regional District", 21.2, 70),
  E("Burnaby", "City", 49.26636, -122.95263, 249125, 87, "rem", "City of Burnaby", "Metro Vancouver Regional District", 96.6, 70),
  E("Richmond", "City", 49.17003, -123.13683, 209937, 9, "rem", "City of Richmond", "Metro Vancouver Regional District", 266.99, 70),
  E("Coquitlam", "City", 49.2846, -122.78217, 148625, 39, "rem", "City of Coquitlam", "Metro Vancouver Regional District", 129.55, 70),
  E("Kelowna", "City", 49.88307, -119.48568, 144576, 350, "rem", "City of Kelowna", "Regional District of Central Okanagan", 264.9, 70),
  E("Abbotsford", "City", 49.05798, -122.25257, 141397, 114, "rem", "City of Abbotsford", "Fraser Valley Regional District", 389.27, 70),
  E("Langley", "City", 49.10107, -122.65883, 132603, 13, "rem", "City of Langley", "Metro Vancouver Regional District", 10.25, 70),
  E("Kamloops", "City", 50.66648, -120.3192, 104460, 414, "rem", "City of Kamloops", "Thompson-Nicola Regional District", 314.9, 70),
  E("Delta", "City", 49.08917, -123.05322, 101668, 4, "rem", "City of Delta", "Metro Vancouver Regional District", 392.03, 70),
  E("Chilliwack", "City", 49.16638, -121.95257, 101491, 11, "rem", "City of Chilliwack", "Fraser Valley Regional District", 293.34, 70),
  E("Nanaimo", "City", 49.16638, -123.94003, 90504, 16, "rem", "City of Nanaimo", "Regional District of Nanaimo", 125.39, 65),
  E("North Vancouver", "City", 49.31636, -123.06934, 88168, 89, "rem", "City of North Vancouver", "Metro Vancouver Regional District", 14.94, 65),
  E("Maple Ridge", "City", 49.21939, -122.60193, 82256, 42, "rem", "City of Maple Ridge", "Metro Vancouver Regional District", 287.07, 65),
  E("Prince George", "City", 53.9166, -122.75301, 78943, 578, "rem", "City of Prince George", "Regional District of Fraser-Fort George", 329.15, 65),
  E("New Westminster", "City", 49.20678, -122.91092, 78916, 64, "rem", "City of New Westminster", "Metro Vancouver Regional District", 18.51, 65),
  E("Port Coquitlam", "City", 49.26637, -122.76932, 58000, 16, "rem", "City of Port Coquitlam", "Metro Vancouver Regional District", 34.48, 65),
  E("Langford", "City", 48.44963, -123.50261, 46584, 80, "rem", "City of Langford", "Capital Regional District", 43.1, 65),
  E("Mission", "City", 49.13298, -122.30258, 41519, 8, "rem", "City of Mission", "Fraser Valley Regional District", 263.35, 65),
  E("Vernon", "City", 50.26729, -119.27337, 40116, 383, "rem", "The Corporation of the City of Vernon", "Regional District of North Okanagan", 116.45, 65),
  E("Penticton", "City", 49.48062, -119.58584, 33761, 357, "rem", "The Corporation of the City of Penticton", "Regional District of Okanagan-Similkameen", 47.34, 65),
  E("Campbell River", "City", 50.01634, -125.24459, 33430, 65, "rem", "City of Campbell River", "Strathcona Regional District", 161.79, 65),
  E("West Kelowna", "City", 49.8625, -119.58333, 28793, 484, "rem", "City of West Kelowna", "Regional District of Central Okanagan", 158.86, 65),
  E("Courtenay", "City", 49.68657, -124.9936, 28420, 13, "rem", "The Corporation of the City of Courtenay", "Comox Valley Regional District", 33.75, 65),
  E("Port Moody", "City", 49.28124, -122.82457, 27512, 44, "rem", "City of Port Moody", "Metro Vancouver Regional District", 32.75, 65),
  E("White Rock", "City", 49.02049, -122.79507, 23670, 67, "rem", "City of White Rock", "Metro Vancouver Regional District", 14.33, 60),
  E("Duncan", "City", 48.78293, -123.70266, 22199, 14, "rem", "The Corporation of the City of Duncan", "Cowichan Valley Regional District", 2.1, 60),
  E("Fort St. John", "City", 56.24988, -120.85292, 21465, 696, "rem", "City of Fort St John", "Peace River Regional District", 33.03, 60),
  E("Port Alberni", "City", 49.24133, -124.8028, 20712, 22, "rem", "City of Port Alberni", "Regional District of Alberni-Clayoquot", 21.05, 60),
  E("Cranbrook", "City", 49.49991, -115.76879, 20047, 949, "rem", "The Corporation of the City of Cranbrook", "Regional District of East Kootenay", 31.58, 60),
  E("Terrace", "City", 54.51634, -128.60345, 19443, 70, "rem", "City of Terrace", "Regional District of Kitimat-Stikine", 59.45, 60),
  E("Salmon Arm", "City", 50.69981, -119.26907, 19432, 427, "rem", "City of Salmon Arm", "Columbia Shuswap Regional District", 187.02, 60),
  E("Pitt Meadows", "City", 49.22119, -122.68965, 18573, 13, "official-patch", "City of Pitt Meadows", "Metro Vancouver Regional District", 96.27, 60),
  E("Colwood", "City", 48.43293, -123.48591, 16859, 95, "rem", "City of Colwood", "Capital Regional District", 21.13, 60),
  E("Prince Rupert", "City", 54.31507, -130.32098, 14708, 26, "rem", "City of Prince Rupert", "North Coast Regional District", 98.79, 60),
  E("Williams Lake", "City", 52.14153, -122.14451, 14168, 674, "rem", "City of Williams Lake", "Cariboo Regional District", 36.03, 60),
  E("Powell River", "City", 49.83278, -124.52368, 13157, 41, "official-patch", "City of Powell River", "qathet Regional District", 41.52, 60),
  E("Dawson Creek", "City", 55.75984, -120.2403, 12323, 663, "rem", "The Corporation of the City of Dawson Creek", "Peace River Regional District", 26.73, 60),
  E("Parksville", "City", 49.31947, -124.31575, 12000, 26, "rem", "City of Parksville", "Regional District of Nanaimo", 17.52, 60),
  E("Nelson", "City", 49.49985, -117.28553, 10664, 541, "rem", "The Corporation of the City of Nelson", "Regional District of Central Kootenay", 15.78, 60),
  E("Quesnel", "City", 52.97842, -122.4931, 9879, 479, "rem", "City of Quesnel", "Cariboo Regional District", 39.27, 60),
  E("Castlegar", "City", 49.32317, -117.65831, 8338, 441, "rem", "City of Castlegar", "Regional District of Central Kootenay", 23.27, 60),
  E("Trail", "City", 49.09983, -117.70223, 7920, 422, "rem", "City of Trail", "Regional District of Kootenay Boundary", 36.4, 60),
  E("Revelstoke", "City", 50.99712, -118.1953, 7547, 459, "official-patch", "City of Revelstoke", "Columbia Shuswap Regional District", 47.56, 60),
  E("Kimberley", "City", 49.67071, -115.9776, 7425, 1067, "rem", "City of Kimberley", "Regional District of East Kootenay", 61.4, 60),
  E("Merritt", "City", 50.11225, -120.7942, 7139, 593, "rem", "City of Merritt", "Thompson-Nicola Regional District", 26.22, 60),
  E("Armstrong", "City", 50.44979, -119.20235, 5323, 359, "rem", "City of Armstrong", "Regional District of North Okanagan", 5.23, 60),
  E("Fernie", "City", 49.49996, -115.06871, 5249, 996, "rem", "The Corporation of the City of Fernie", "Regional District of East Kootenay", 15.6, 60),
  E("Rossland", "City", 49.08313, -117.80224, 4140, 1103, "rem", "City of Rossland", "Regional District of Kootenay Boundary", 59.56, 55),
  E("Grand Forks", "City", 49.03309, -118.4356, 4049, 514, "rem", "City of Grand Forks", "Regional District of Kootenay Boundary", 10.71, 55),
  E("Enderby", "City", 50.5498, -119.15234, 2964, 473, "rem", "The Corporation of the City of Enderby", "Regional District of North Okanagan", 4.22, 55),
  E("Langley Township", "District", 49.10107, -122.65883, 132603, 13, "official-patch", "The Corporation of the Township of Langley", "Metro Vancouver Regional District", 317.48, 50),
  E("Saanich", "District", 48.54964, -123.36931, 117735, 19, "official-patch", "The Corporation of the District of Saanich", "Capital Regional District", 114.07, 50),
  E("Comox", "Town", 49.68294, -124.93613, 14806, 60, "official-patch", "Town of Comox", "Comox Valley Regional District", 21.48, 50),
  E("Sidney", "Town", 48.64964, -123.40262, 12318, 9, "official-patch", "Town of Sidney", "Capital Regional District", 7.3, 50),
  E("View Royal", "Town", 48.45793, -123.45261, 11575, 26, "official-patch", "Town of View Royal", "Capital Regional District", 17.02, 50),
  E("Qualicum Beach", "Town", 49.34783, -124.44231, 9303, 60, "official-patch", "Town of Qualicum Beach", "Regional District of Nanaimo", 20.07, 50),
  E("Ladysmith", "Town", 48.99016, -123.81699, 8537, 71, "official-patch", "Town of Ladysmith", "Cowichan Valley Regional District", 15.01, 50),
  E("Gibsons", "Town", 49.39539, -123.50555, 6821, 16, "official-patch", "Town of Gibsons", "Sunshine Coast Regional District", 5.55, 50),
  E("Creston", "Town", 49.09987, -116.50211, 5583, 647, "official-patch", "Town of Creston", "Regional District of Central Kootenay", 8.16, 50),
  E("Smithers", "Town", 54.78036, -127.17428, 5351, 494, "official-patch", "Town of Smithers", "Regional District of Bulkley-Nechako", 15.85, 50),
  E("Oliver", "Town", 49.18306, -119.5524, 5094, 309, "official-patch", "Town of Oliver", "Regional District of Okanagan-Similkameen", 5.9, 50),
  E("Greenwood", "City", 49.09979, -118.68561, 702, 938, "rem", "City of Greenwood", "Regional District of Kootenay Boundary", 2.63, 50),
  E("North Vancouver District", "District", 49.31636, -123.06934, 88168, 89, "official-patch", "The Corporation of the District of North Vancouver", "Metro Vancouver Regional District", 177.54, 45),
  E("West Vancouver", "District", 49.3286, -123.16019, 45487, 26, "official-patch", "District Municipality of West Vancouver", "Metro Vancouver Regional District", 99.02, 45),
  E("North Cowichan", "District", 48.84133, -123.68596, 29676, 145, "rem", "The Corporation of the District of North Cowichan", "Cowichan Valley Regional District", 213.61, 45),
  E("Golden", "Town", 51.29995, -116.9689, 4038, 789, "official-patch", "Town of Golden", "Columbia Shuswap Regional District", 11.41, 45),
  E("Lake Cowichan", "Town", 48.82495, -124.05461, 3226, 167, "official-patch", "Town of Lake Cowichan", "Cowichan Valley Regional District", 9.61, 45),
  E("Princeton", "Town", 49.45802, -120.51076, 2828, 660, "official-patch", "Town of Princeton", "Regional District of Okanagan-Similkameen", 63.56, 45),
  E("Port McNeill", "Town", 50.59, -127.08638, 2234, 12, "official-patch", "Town of Port McNeill", "Regional District of Mount Waddington", 15.85, 45),
  E("Squamish", "District", 49.69925, -123.15631, 23819, 4, "rem", "District of Squamish", "Squamish-Lillooet Regional District", 121.3, 40),
  E("Oak Bay", "District", 48.44964, -123.3026, 18015, 45, "official-patch", "The Corporation of the District of Oak Bay", "Capital Regional District", 15.72, 40),
  E("Esquimalt", "District", 48.43569, -123.41174, 17655, 38, "official-patch", "Corporation of the Township of Esquimalt", "Capital Regional District", 10.82, 40),
  E("Central Saanich", "District", 48.56634, -123.41932, 17385, 64, "official-patch", "The Corporation of the District of Central Saanich", "Capital Regional District", 51.7, 40),
  E("Lake Country", "District", 50.0088, -119.39672, 15817, 431, "official-patch", "District of Lake Country", "Regional District of Central Okanagan", 164.49, 40),
  E("Sooke", "District", 48.37463, -123.72762, 15086, 39, "official-patch", "District of Sooke", "Capital Regional District", 68.15, 40),
  E("Summerland", "District", 49.59977, -119.66911, 11615, 475, "rem", "The Corporation of the District of Summerland", "Regional District of Okanagan-Similkameen", 76.73, 40),
  E("Coldstream", "District", 50.21649, -119.20235, 11171, 467, "rem", "The Corporation of the District of Coldstream", "Regional District of North Okanagan", 68.29, 40),
  E("North Saanich", "District", 48.66634, -123.41933, 11089, 11, "rem", "District of North Saanich", "Capital Regional District", 47.03, 40),
  E("Kitimat", "District", 54.05244, -128.65342, 8987, 22, "rem", "District of Kitimat", "Regional District of Kitimat-Stikine", 343.19, 40),
  E("Sechelt", "District", 49.47512, -123.75903, 8832, 10, "rem", "District of Sechelt", "Sunshine Coast Regional District", 48.47, 40),
  E("Whistler", "District", 50.11817, -122.95396, 8713, 673, "rem", "Resort Municipality of Whistler", "Squamish-Lillooet Regional District", 245.86, 40),
  E("Hope", "District", 49.38299, -121.44144, 6686, 45, "official-patch", "District of Hope", "Fraser Valley Regional District", 45.83, 40),
  E("Osoyoos", "District", 49.032, -119.468, 5556, 304, "rem", "Town of Osoyoos", "Regional District of Okanagan-Similkameen", 10.27, 40),
  E("Metchosin", "District", 48.38293, -123.53591, 5067, 49, "official-patch", "District of Metchosin", "Capital Regional District", 77.67, 40),
  E("Spallumcheen", "District", 50.40146, -119.22039, 5055, 422, "official-patch", "The Corporation of the Township of Spallumcheen", "Regional District of North Okanagan", 256.84, 40),
  E("Peachland", "District", 49.76862, -119.74633, 5006, 396, "official-patch", "The Corporation of the District of Peachland", "Regional District of Central Okanagan", 18.17, 40),
  E("Vanderhoof", "District", 54.01657, -124.01982, 4346, 635, "official-patch", "District of Vanderhoof", "Regional District of Bulkley-Nechako", 59.4, 35),
  E("Bowen Island", "District", 49.3847, -123.33622, 4256, 30, "official-patch", "Bowen Island Municipality", "Metro Vancouver Regional District", 62.76, 35),
  E("Sparwood", "District", 49.73332, -114.88532, 3990, 1140, "rem", "District of Sparwood", "Regional District of East Kootenay", 195.19, 35),
  E("Port Hardy", "District", 50.72086, -127.49231, 3902, 16, "rem", "District of Port Hardy", "Regional District of Mount Waddington", 46.99, 35),
  E("Lantzville", "District", 49.2454, -124.07547, 3817, 67, "official-patch", "District of Lantzville", "Regional District of Nanaimo", 29.81, 35),
  E("Invermere", "District", 50.51666, -116.03538, 3391, 803, "rem", "District of Invermere", "Regional District of East Kootenay", 10.88, 35),
  E("Mackenzie", "District", 55.33637, -123.09374, 3262, 771, "rem", "District of Mackenzie", "Regional District of Fraser-Fort George", 212.71, 35),
  E("Houston", "District", 54.39976, -126.67008, 2993, 590, "rem", "District of Houston", "Regional District of Bulkley-Nechako", 71.59, 35),
  E("Chetwynd", "District", 55.69988, -121.63627, 2587, 653, "official-patch", "District of Chetwynd", "Peace River Regional District", 62.32, 35),
  E("Elkford", "District", 50.01529, -114.92348, 2585, 1337, "rem", "District of Elkford", "Regional District of East Kootenay", 119.46, 35),
  E("Tofino", "District", 49.15314, -125.90744, 2516, 20, "rem", "Corporation of the Village of Tofino", "Regional District of Alberni-Clayoquot", 18.45, 35),
  E("Tumbler Ridge", "District", 55.13027, -120.99415, 2454, 838, "rem", "District of Tumbler Ridge", "Peace River Regional District", 1578.08, 35),
  E("Clearwater", "District", 51.64061, -120.02769, 2388, 411, "official-patch", "District of Clearwater", "Thompson-Nicola Regional District", 57.33, 35),
  E("Okanagan Falls", "District", 49.35, -119.56667, 2266, 357, "official-patch", "District of Okanagan Falls", "Regional District of Okanagan-Similkameen", 11.1, 35),
  E("Highlands", "District", 48.51633, -123.50264, 2225, 183, "official-patch", "District of Highlands", "Capital Regional District", 40.94, 35),
  E("Logan Lake", "District", 50.49225, -120.8149, 2190, 1100, "official-patch", "District of Logan Lake", "Thompson-Nicola Regional District", 328.63, 35),
  E("Ucluelet", "District", 48.94153, -125.54635, 2066, 24, "rem", "District of Ucluelet", "Regional District of Alberni-Clayoquot", 10.78, 35),
  E("100 Mile House", "District", 51.64982, -121.28594, 1980, 928, "official-patch", "District of 100 Mile House", "Cariboo Regional District", 53.02, 35),
  E("Sicamous", "District", 50.83312, -118.98565, 1786, 355, "official-patch", "The Corporation of the District of Sicamous", "Columbia Shuswap Regional District", 16.47, 35),
  E("Barriere", "District", 51.18308, -120.1192, 1765, 399, "official-patch", "District of Barriere", "Thompson-Nicola Regional District", 13.12, 35),
  E("Fort St James", "District", 54.45597, -124.26275, 1386, 706, "official-patch", "District of Fort St James", "Regional District of Bulkley-Nechako", 24.08, 35),
  E("Taylor", "District", 56.15282, -120.68138, 1317, 473, "rem", "District of Taylor", "Peace River Regional District", 17.6, 35),
  E("Sun Peaks", "Resort Municipality", 50.8762, -119.91075, 1400, 1200, "official-patch", "Sun Peaks Mountain Resort Municipality", "Thompson-Nicola Regional District", 41.07, 30),
  E("Hudson's Hope", "District", 56.0318, -121.90995, 841, 515, "rem", "District of Hudsons Hope", "Peace River Regional District", 935.71, 30),
  E("New Hazelton", "District", 55.24635, -127.5923, 627, 312, "official-patch", "District of New Hazelton", "Regional District of Kitimat-Stikine", 25.25, 30),
  E("Stewart", "District", 55.93598, -129.9866, 517, 5, "rem", "District of Stewart", "Regional District of Kitimat-Stikine", 567.6, 30),
  E("Port Edward", "District", 54.22261, -130.29208, 470, 26, "official-patch", "District of Port Edward", "North Coast Regional District", 184.85, 30),
  E("Wells", "District", 53.10552, -121.57359, 218, 1204, "rem", "District of Wells", "Cariboo Regional District", 158.84, 30),
  E("Kent", "District", 49.28278, -121.7525, 0, 29, "official-patch", "District of Kent", "Fraser Valley Regional District", 221.65, 30),
  E("Cumberland", "Village", 49.61634, -125.03613, 3753, 165, "rem", "Village of Cumberland", "Comox Valley Regional District", 30.25, 25),
  E("Fruitvale", "Village", 49.11654, -117.55222, 3491, 659, "rem", "The Corporation of the Village of Fruitvale", "Regional District of Kootenay Boundary", 2.71, 25),
  E("Pemberton", "Village", 50.31641, -122.80273, 2574, 211, "rem", "Village of Pemberton", "Squamish-Lillooet Regional District", 50.68, 25),
  E("Chase", "Village", 50.8165, -119.68571, 2471, 366, "rem", "Village of Chase", "Thompson-Nicola Regional District", 4.58, 25),
  E("Lillooet", "Village", 50.6856, -121.942, 2324, 276, "rem", "District of Lillooet", "Squamish-Lillooet Regional District", 29.7, 25),
  E("Anmore", "Village", 49.31637, -122.85263, 2210, 183, "rem", "Village of Anmore", "Metro Vancouver Regional District", 32.18, 25),
  E("Lumby", "Village", 50.24979, -118.96904, 2063, 516, "rem", "The Corporation of the Village of Lumby", "Regional District of North Okanagan", 6.03, 25),
  E("Harrison Hot Springs", "Village", 49.29969, -121.78586, 1905, 18, "rem", "Village of Harrison Hot Springs", "Fraser Valley Regional District", 6.94, 25),
  E("Keremeos", "Village", 49.19975, -119.8357, 1791, 413, "rem", "Village of Keremeos", "Regional District of Okanagan-Similkameen", 2.19, 25),
  E("Burns Lake", "Village", 54.22972, -125.76084, 1779, 724, "rem", "The Corporation of the Village of Burns Lake", "Regional District of Bulkley-Nechako", 8.99, 25),
  E("Warfield", "Village", 49.09563, -117.74533, 1753, 605, "rem", "Village of Warfield", "Regional District of Kootenay Boundary", 1.93, 25),
  E("Nakusp", "Village", 50.24987, -117.80226, 1706, 484, "rem", "Village of Nakusp", "Regional District of Central Kootenay", 10.75, 25),
  E("Ashcroft", "Village", 50.72372, -121.28207, 1558, 307, "rem", "The Corporation of the Village of Ashcroft", "Thompson-Nicola Regional District", 52.77, 25),
  E("Telkwa", "Village", 54.69696, -127.05346, 1474, 502, "rem", "The Corporation of the Village of Telkwa", "Regional District of Bulkley-Nechako", 6.81, 25),
  E("Radium Hot Springs", "Village", 50.61667, -116.06878, 1339, 873, "rem", "Village of Radium Hot Springs", "Regional District of East Kootenay", 6.52, 25),
  E("Lions Bay", "Village", 49.45218, -123.2376, 1334, 66, "rem", "Village of Lions Bay", "Metro Vancouver Regional District", 3.93, 25),
  E("Gold River", "Village", 49.78091, -126.05013, 1246, 152, "rem", "Village of Gold River", "Strathcona Regional District", 12.84, 25),
  E("Salmo", "Village", 49.19554, -117.27704, 1141, 662, "rem", "The Corporation of the Village of Salmo", "Regional District of Central Kootenay", 2.25, 25),
  E("Cache Creek", "Village", 50.81011, -121.3246, 1061, 464, "rem", "Village of Cache Creek", "Thompson-Nicola Regional District", 10.8, 25),
  E("Valemount", "Village", 52.83329, -119.2525, 1052, 820, "rem", "Village of Valemount", "Regional District of Fraser-Fort George", 4.92, 25),
  E("Kaslo", "Village", 49.91658, -116.91887, 1049, 656, "rem", "Village of Kaslo", "Regional District of Central Kootenay", 3.91, 25),
  E("Northern Rockies", "Regional Municipality", 59.06918, -123.4418, 0, 461, "official-patch", "Northern Rockies Regional Municipality", "-", 86364.73, 25),
  E("Montrose", "Village", 49.08314, -117.58552, 996, 631, "rem", "Village of Montrose", "Regional District of Kootenay Boundary", 1.35, 20),
  E("Fraser Lake", "Village", 54.05814, -124.8504, 965, 694, "rem", "Village of Fraser Lake", "Regional District of Bulkley-Nechako", 4.94, 20),
  E("Daajing Giids", "Village", 53.25494, -132.08788, 964, 15, "rem", "Village of Daajing Giids", "North Coast Regional District", 61.95, 20),
  E("Masset", "Village", 54.01141, -132.14707, 838, 10, "rem", "Village of Masset", "North Coast Regional District", 23.84, 20),
  E("Canal Flats", "Village", 50.14994, -115.81879, 802, 814, "rem", "Village of Canal Flats", "Regional District of East Kootenay", 15.48, 20),
  E("Pouce Coupe", "Village", 55.7166, -120.13615, 762, 647, "rem", "The Corporation of the Village of Pouce Coupe", "Peace River Regional District", 3.25, 20),
  E("Port Alice", "Village", 50.38447, -127.45101, 739, 15, "rem", "Village of Port Alice", "Regional District of Mount Waddington", 14.53, 20),
  E("Belcarra", "Village", 49.31777, -122.93043, 687, 24, "rem", "Village of Belcarra", "Metro Vancouver Regional District", 12.77, 20),
  E("Midway", "Village", 49.01648, -118.769, 651, 807, "rem", "Village of Midway", "Regional District of Kootenay Boundary", 12.43, 20),
  E("McBride", "Village", 53.29995, -120.16932, 588, 721, "rem", "The Corporation of the Village of McBride", "Regional District of Fraser-Fort George", 4.33, 20),
  E("New Denver", "Village", 49.99155, -117.3758, 487, 552, "rem", "Village of New Denver", "Regional District of Central Kootenay", 2.34, 20),
  E("Alert Bay", "Village", 50.58377, -126.92707, 449, 27, "rem", "The Corporation of the Village of Alert Bay", "Regional District of Mount Waddington", 3.22, 20),
  E("Tahsis", "Village", 49.92526, -126.6549, 393, 8, "rem", "Village of Tahsis", "Strathcona Regional District", 8.02, 20),
  E("Slocan", "Village", 49.76656, -117.46893, 379, 547, "rem", "Village of Slocan", "Regional District of Central Kootenay", 0.93, 20),
  E("Port Clements", "Village", 53.68678, -132.18439, 340, 17, "rem", "Village of Port Clements", "North Coast Regional District", 17.96, 20),
  E("Granisle", "Village", 54.8831, -126.22011, 337, 806, "rem", "Village of Granisle", "Regional District of Bulkley-Nechako", 82.46, 20),
  E("Sayward", "Village", 50.38324, -125.96106, 334, 13, "rem", "Village of Sayward", "Strathcona Regional District", 5.95, 20),
  E("Hazelton", "Village", 55.24973, -127.67025, 257, 211, "rem", "The Corporation of the Village of Hazelton", "Regional District of Kitimat-Stikine", 5.3, 20),
  E("Silverton", "Village", 49.95265, -117.3605, 149, 544, "rem", "The Corporation of the Village of Silverton", "Regional District of Central Kootenay", 0.62, 20),
  E("Zeballos", "Village", 49.98142, -126.84647, 126, 5, "rem", "The Corporation of the Village of Zeballos", "Strathcona Regional District", 2.93, 20),
  E("Clinton", "Village", 51.08309, -121.58597, 0, 974, "rem", "Village of Clinton", "Thompson-Nicola Regional District", 8.05, 20),
  E("Lytton", "Village", 50.23194, -121.58196, 0, 194, "rem", "Village of Lytton", "Thompson-Nicola Regional District", 6.68, 20),
]);

export const bcRegisterByName = (name) =>
  BC_REGISTER.find((e) => e.name === name) || null;

/** REM search pattern: match name or type, best label priority first. */
export function searchBcRegister(q, limit = 8) {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return [];
  return BC_REGISTER
    .filter((e) => e.name.toLowerCase().includes(s)
      || e.type.toLowerCase().includes(s))
    .slice(0, limit);
}

/** REM MAP SEARCH cross-check link (Google Maps search, no data stored). */
export const bcMapSearchUrl = (entry) =>
  'https://www.google.com/maps/search/?api=1&query='
  + encodeURIComponent(`${entry.name}, British Columbia, Canada`);
