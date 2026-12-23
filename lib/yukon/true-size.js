// lib/yukon/true-size.js — Yukon REM connected + texture wraps final
// (Merlin, Dec 23 2026: true-size layer-by-layer, same as BC;
// REM verbatim + official patches, 1 unit = 1 metre,
// scale-to-fit zoom, wraps every layer, REM connected final.
// Honest modelled vs surveyed in infoLines; evidence in
// ~/workspace/territories-true-size/.)
import { makeTerritory } from '../provinces/territory-engine.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const YUKON_TRUE_SIZE = withPopulationTraffic(makeTerritory({
 "name": "Yukon",
 "slug": "yukon",
 "accent": "#f5c542",
 "bounds": {
  "latMin": 59.8,
  "latMax": 69.7,
  "lonMin": -141.2,
  "lonMax": -123.5
 },
 "spawnPlace": "Whitehorse",
 "fitAltM": 1250000,
 "baseElev": {
  "latSouth": 60,
  "elevSouth": 750,
  "latNorth": 69.5,
  "elevNorth": 120
 },
 "registerMeta": {
  "province": "Yukon",
  "remCount": 16,
  "patchCount": 8,
  "total": 24,
  "officialTotal": 24,
  "sources": [
   "REM yukon.html verbatim 16",
   "Statistics Canada 2021 census subdivisions (8 patches)",
   "Government of Yukon communities/highways; Yukon Energy"
  ],
  "typeDisagreements": [
   "Dawson City: REM Town; official City of Dawson (town status)",
   "Carmacks/Haines Junction/Mayo/Teslin: REM Village; census Town status",
   "Keno City patch = Statistics Canada Keno Hill settlement"
  ]
 },
 "register": [
  {
   "name": "Whitehorse",
   "type": "City",
   "lat": 60.7212,
   "lon": -135.0568,
   "pop": 28201,
   "elevM": 635,
   "source": "rem",
   "corporate": "City of Whitehorse",
   "remOriginal": true,
   "labelPriority": 90,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Dawson City",
   "type": "Town",
   "lat": 64.0601,
   "lon": -139.432,
   "pop": 1577,
   "elevM": 320,
   "source": "rem",
   "corporate": "City of Dawson",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Faro",
   "type": "Town",
   "lat": 62.2319,
   "lon": -133.3536,
   "pop": 440,
   "elevM": 710,
   "source": "rem",
   "corporate": "Town of Faro",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Watson Lake",
   "type": "Town",
   "lat": 60.0631,
   "lon": -128.7147,
   "pop": 1046,
   "elevM": 690,
   "source": "rem",
   "corporate": "Town of Watson Lake",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Carmacks",
   "type": "Village",
   "lat": 62.0933,
   "lon": -136.2917,
   "pop": 588,
   "elevM": 540,
   "source": "rem",
   "corporate": "Village of Carmacks",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Haines Junction",
   "type": "Village",
   "lat": 60.7533,
   "lon": -137.51,
   "pop": 688,
   "elevM": 595,
   "source": "rem",
   "corporate": "Village of Haines Junction",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Mayo",
   "type": "Village",
   "lat": 63.5931,
   "lon": -135.8961,
   "pop": 188,
   "elevM": 504,
   "source": "rem",
   "corporate": "Village of Mayo",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Teslin",
   "type": "Village",
   "lat": 60.1683,
   "lon": -132.725,
   "pop": 248,
   "elevM": 705,
   "source": "rem",
   "corporate": "Village of Teslin",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Old Crow",
   "type": "Settlement",
   "lat": 67.5686,
   "lon": -139.8378,
   "pop": 236,
   "elevM": 251,
   "source": "rem",
   "corporate": "Vuntut Gwitchin First Nation community",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Pelly Crossing",
   "type": "Settlement",
   "lat": 62.8231,
   "lon": -136.5789,
   "pop": 353,
   "elevM": 470,
   "source": "rem",
   "corporate": "Selkirk First Nation community",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Ross River",
   "type": "Settlement",
   "lat": 61.98,
   "lon": -132.4467,
   "pop": 310,
   "elevM": 690,
   "source": "rem",
   "corporate": "Ross River Dena Council community",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Tagish",
   "type": "Settlement",
   "lat": 60.3017,
   "lon": -134.2717,
   "pop": 267,
   "elevM": 660,
   "source": "rem",
   "corporate": "Tagish community",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Carcross",
   "type": "Settlement",
   "lat": 60.1772,
   "lon": -134.7078,
   "pop": 301,
   "elevM": 660,
   "source": "rem",
   "corporate": "Carcross/Tagish First Nation community",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Beaver Creek",
   "type": "Settlement",
   "lat": 62.3806,
   "lon": -140.8778,
   "pop": 78,
   "elevM": 660,
   "source": "rem",
   "corporate": "White River First Nation community",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Destruction Bay",
   "type": "Settlement",
   "lat": 61.255,
   "lon": -138.8,
   "pop": 38,
   "elevM": 790,
   "source": "rem",
   "corporate": "Kluane First Nation area community",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Burwash Landing",
   "type": "Settlement",
   "lat": 61.3569,
   "lon": -139.0236,
   "pop": 71,
   "elevM": 810,
   "source": "rem",
   "corporate": "Kluane First Nation community",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Ibex Valley",
   "type": "Hamlet",
   "lat": 60.85,
   "lon": -135.48,
   "pop": 390,
   "elevM": 700,
   "source": "official-patch",
   "corporate": "Ibex Valley hamlet",
   "remOriginal": false,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Mount Lorne",
   "type": "Hamlet",
   "lat": 60.27,
   "lon": -134.85,
   "pop": 430,
   "elevM": 760,
   "source": "official-patch",
   "corporate": "Mount Lorne hamlet",
   "remOriginal": false,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Upper Liard",
   "type": "Settlement",
   "lat": 60.03,
   "lon": -128.87,
   "pop": 142,
   "elevM": 700,
   "source": "official-patch",
   "corporate": "Upper Liard settlement",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Johnsons Crossing",
   "type": "Settlement",
   "lat": 60.4833,
   "lon": -133.3,
   "pop": 13,
   "elevM": 700,
   "source": "official-patch",
   "corporate": "Johnsons Crossing settlement",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Keno City",
   "type": "Settlement",
   "lat": 63.9083,
   "lon": -135.3111,
   "pop": 20,
   "elevM": 970,
   "source": "official-patch",
   "corporate": "Keno Hill census settlement",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Stewart Crossing",
   "type": "Settlement",
   "lat": 63.3833,
   "lon": -136.6833,
   "pop": 36,
   "elevM": 450,
   "source": "official-patch",
   "corporate": "Stewart Crossing settlement",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Swift River",
   "type": "Settlement",
   "lat": 60.0167,
   "lon": -131.1833,
   "pop": 11,
   "elevM": 760,
   "source": "official-patch",
   "corporate": "Swift River settlement",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Marsh Lake",
   "type": "Settlement",
   "lat": 60.45,
   "lon": -134.35,
   "pop": 746,
   "elevM": 660,
   "source": "official-patch",
   "corporate": "Marsh Lake community",
   "remOriginal": false,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  }
 ],
 "landPolygons": [
  [
   [
    60.0,
    -141.0
   ],
   [
    69.65,
    -141.0
   ],
   [
    69.6,
    -139.5
   ],
   [
    69.35,
    -137.5
   ],
   [
    68.9,
    -136.5
   ],
   [
    67.8,
    -136.2
   ],
   [
    66.8,
    -136.8
   ],
   [
    65.8,
    -136.5
   ],
   [
    64.8,
    -135.8
   ],
   [
    64.2,
    -134.5
   ],
   [
    63.5,
    -132.5
   ],
   [
    62.5,
    -130.5
   ],
   [
    61.5,
    -128.5
   ],
   [
    60.6,
    -126.5
   ],
   [
    60.0,
    -124.8
   ],
   [
    60.0,
    -141.0
   ]
  ]
 ],
 "seaPolygons": [
  [
   [
    69.2,
    -142.5
   ],
   [
    71.5,
    -142.5
   ],
   [
    71.5,
    -134.0
   ],
   [
    69.0,
    -135.5
   ],
   [
    69.35,
    -137.5
   ],
   [
    69.6,
    -139.5
   ],
   [
    69.65,
    -141.0
   ],
   [
    69.2,
    -142.5
   ]
  ]
 ],
 "peaks": [
  {
   "name": "Mount Logan",
   "lat": 60.567,
   "lon": -140.405,
   "elevM": 5959
  },
  {
   "name": "Mount Saint Elias",
   "lat": 60.293,
   "lon": -140.931,
   "elevM": 5489
  },
  {
   "name": "Mount Lucania",
   "lat": 61.033,
   "lon": -140.467,
   "elevM": 5226
  },
  {
   "name": "King Peak",
   "lat": 60.983,
   "lon": -140.65,
   "elevM": 5173
  },
  {
   "name": "Mount Wood",
   "lat": 61.233,
   "lon": -140.517,
   "elevM": 4842
  },
  {
   "name": "Mount Vancouver",
   "lat": 60.383,
   "lon": -139.683,
   "elevM": 4812
  },
  {
   "name": "Keele Peak",
   "lat": 63.433,
   "lon": -130.317,
   "elevM": 2972
  },
  {
   "name": "Tombstone Mountain",
   "lat": 64.417,
   "lon": -138.683,
   "elevM": 2193
  }
 ],
 "ridges": [
  {
   "points": [
    [
     60.0,
     -141.0
    ],
    [
     60.6,
     -140.4
    ],
    [
     61.2,
     -140.0
    ],
    [
     61.6,
     -139.2
    ]
   ],
   "heightM": 3400,
   "widthDeg": 0.9
  },
  {
   "points": [
    [
     61.0,
     -132.0
    ],
    [
     62.0,
     -131.0
    ],
    [
     63.0,
     -130.3
    ],
    [
     64.0,
     -130.0
    ]
   ],
   "heightM": 2200,
   "widthDeg": 1.1
  },
  {
   "points": [
    [
     65.5,
     -137.0
    ],
    [
     66.5,
     -136.5
    ],
    [
     67.5,
     -136.3
    ],
    [
     68.5,
     -136.8
    ]
   ],
   "heightM": 1500,
   "widthDeg": 0.8
  },
  {
   "points": [
    [
     64.2,
     -138.8
    ],
    [
     64.6,
     -138.3
    ],
    [
     65.2,
     -137.8
    ]
   ],
   "heightM": 1600,
   "widthDeg": 0.7
  },
  {
   "points": [
    [
     60.8,
     -134.5
    ],
    [
     61.5,
     -133.5
    ],
    [
     62.2,
     -132.8
    ]
   ],
   "heightM": 1500,
   "widthDeg": 0.9
  },
  {
   "points": [
    [
     59.9,
     -135.2
    ],
    [
     60.4,
     -135.6
    ],
    [
     61.0,
     -136.2
    ]
   ],
   "heightM": 1700,
   "widthDeg": 0.7
  }
 ],
 "zones": [
  {
   "id": "alpine",
   "name": "Alpine / Icefield",
   "trees": "rock, snow, Kluane icefields",
   "lat": 60.7,
   "lon": -139.8,
   "tint": "#c9d4dc"
  },
  {
   "id": "subalpine",
   "name": "Subalpine",
   "trees": "spruce, fir, alpine meadow",
   "lat": 61.2,
   "lon": -135.5,
   "tint": "#3d6b52"
  },
  {
   "id": "boreal",
   "name": "Boreal Forest",
   "trees": "white/black spruce, lodgepole pine, aspen, birch",
   "lat": 62.5,
   "lon": -135.0,
   "tint": "#4a7d4f"
  },
  {
   "id": "tundra",
   "name": "Arctic Tundra",
   "trees": "treeless tundra, Old Crow Flats wetlands",
   "lat": 68.0,
   "lon": -139.0,
   "tint": "#8a8f5f"
  }
 ],
 "zoneBands": [
  {
   "maxLat": 66.3,
   "id": "boreal"
  },
  {
   "maxLat": 90,
   "id": "tundra"
  }
 ],
 "infoLines": [
  "Register: 24 communities plotted at true positions — 16 from Merlin REM (yukon.html) verbatim (gold) + 8 official patches (cyan) diffed against Statistics Canada 2021 census subdivisions: Ibex Valley, Mount Lorne, Upper Liard, Johnsons Crossing, Keno City, Stewart Crossing, Swift River, Marsh Lake. Yukon has 8 municipalities; the rest are settlements/hamlets. Populations 2021 census, small settlements approximate. Type disagreements named in register meta.",
  "Layer 1 terrain: 1 unit = 1 metre, scale-to-fit zoom whole Yukon to one street. Saint Elias peaks at true height (Logan 5,959 m, Canada highest), Mackenzie/Richardson/Ogilvie ridges, boreal forest south, Arctic tundra north of treeline. Interpolated relief between researched anchors, not a surveyed DEM; border/coast simplified polygons.",
  "Layer 2 water/ice: Beaufort Sea + Herschel Island, 10 lakes at researched surface elevations (Kluane 781 m), 9 rivers source to mouth (Yukon River 3,185 km system, Pelly, Stewart, Klondike, Liard, Alsek, Porcupine, Peel, Firth). No researched waterfall layer claimed for Yukon — honest none rather than invented falls. Shorelines simplified ellipses/polylines, river widths representative true metres, centreline symbol at territory zoom. Winter ice cover is seasonal reality, modelled surface is open-water geometry.",
  "Layer 3 placement validation: every register point checked against the simplified Yukon land polygon and anchor distances (Whitehorse-Dawson, Whitehorse-Watson Lake). Signposts name + REM type, footprint discs population-tier symbols not boundaries. No buildings yet at this layer in sequence.",
  "Layer 4 roads + streetlights: 9 numbered territorial highways as researched centrelines through true community points (Alaska Hwy 1 Yukon section 957 km, Klondike 2, Haines 3, Campbell 4 583 km, Dempster 5 Yukon section 465 km gravel, Canol 6, Top of the World 9 seasonal, Nahanni Range 10, Silver Trail 11), named streets in Whitehorse/Dawson/Watson Lake/Haines Junction with modelled address ranges. Geometry is simplified researched polyline, not NRN extraction yet. Streetlights modelled in communities only — Yukon highways between towns are unlit, like real Yukon.",
  "Layer 5 rail: Yukon has NO freight/mainline railway and no rail connection to the south — honest near-none. The one operating railway touching Yukon is the heritage White Pass & Yukon Route from Skagway, Alaska to Carcross (seasonal tourist trains, modelled at 32 km/h). No invented stations or trains.",
  "Layer 6 crossings: named bridges at true places (Nisutlin Bay Bridge Teslin 584 m, Robert Campbell, Klondike River, Stewart River, Liard River, Pelly River), George Black free seasonal ferry at Dawson (no bridge there — Top of the World Highway depends on it), no road tunnels claimed, no ocean port in Yukon (tidewater via Haines/Skagway Alaska), Whitehorse river landing. Ferry modelled, not live.",
  "Layer 7 power + dams + water/sewer underground: hydro Whitehorse Rapids 40 MW, Aishihik 37 MW, Mayo 15 MW, Fish Lake 1.3 MW, Haeckel Hill wind 0.8 MW; diesel islands Watson Lake/Old Crow/Beaver Creek/Burwash (not on grid); modelled transmission corridors (not surveyed right-of-way); water treatment + trucked-water honesty; underground mines/permafrost below surface. Capacity published, never live output.",
  "Layer 8 built + addresses: landmarks SS Klondike, Yukon Legislative Building, Diamond Tooth Gerties, Dredge No. 4, Sign Post Forest, Miles Canyon; modelled building clusters sized by community population (archetypes, not footprint extracts); named streets carry address ranges, gold plaques odd/even law in INFO.",
  "Layer 9 nature: Kluane/Ivvavik/Vuntut national parks + 5 territorial parks at researched areas (simplified discs, not surveyed boundaries), small modelled farm patchwork near Whitehorse (Yukon agriculture is small — named), boreal/tundra forest zones, government campground picnic tables as labelled estimates (not exact counts).",
  "Airports layer (critical north): 12 community airports, Whitehorse runway 2,896 m true, Dawson/Watson Lake regional, gravel strips representative lengths labelled; modelled Air North pattern routes (ATR 42 480 km/h, 737 780 km/h, Caravan 300) incl. external Vancouver/Yellowknife/Inuvik gateways — modelled, not live/timetable/navigation.",
  "Layer 10 life: modelled highway traffic at true speeds (Alaska Hwy 90, Dempster gravel 80), George Black ferry sailing, people density by community, 7 animal habitat patterns (Porcupine caribou, moose, grizzly, Dall sheep, wood bison, Chinook, raven — habitat not tracked), climate normals Whitehorse/Dawson/Old Crow (normals not live weather), true local time day/night.",
  "REM connected + wraps final: REM directory in-world (24 = 16 REM + 8 patches cyan), type filter, tap target-lock, FLY THERE, MAP SEARCH cross-check only. Every layer texture-wrapped mirrored every edge (shared BC inventory + northern sea-ice/tundra/diesel/utilidor/sealift/winter-road/gravel-strip/inuksuk surfaces), dashed symbol lines per layer, no bare surfaces, no magenta."
 ],
 "layerTitle": "1 unit = 1 metre · Yukon REM connected + texture wraps final",
 "layerHeading": "REM connected + texture wraps final — true-size, scale-to-fit zoom, REM register.",
 "portals": [
  {
   "label": "Northwest Territories True Size",
   "short": "NWT",
   "route": "/northwest-territories",
   "kind": "city"
  },
  {
   "label": "Nunavut True Size",
   "short": "NUNAVUT",
   "route": "/nunavut",
   "kind": "city"
  }
 ],
 "water": {
  "seaAnchors": [
   {
    "name": "Beaufort Sea",
    "lat": 70.2,
    "lon": -139.0,
    "priority": 90
   },
   {
    "name": "Herschel Island (Qikiqtaruk)",
    "lat": 69.58,
    "lon": -139.05,
    "priority": 70
   }
  ],
  "lakes": [
   {
    "name": "Kluane Lake",
    "lat": 61.25,
    "lon": -138.75,
    "rLat": 0.3,
    "rLon": 0.55,
    "rot": 0.5,
    "elevM": 781,
    "priority": 86
   },
   {
    "name": "Teslin Lake",
    "lat": 60.3,
    "lon": -132.95,
    "rLat": 0.35,
    "rLon": 0.14,
    "rot": 0.2,
    "elevM": 680,
    "priority": 80
   },
   {
    "name": "Lake Laberge",
    "lat": 61.25,
    "lon": -135.1,
    "rLat": 0.28,
    "rLon": 0.1,
    "rot": 0.1,
    "elevM": 635,
    "priority": 78
   },
   {
    "name": "Marsh Lake",
    "lat": 60.45,
    "lon": -134.35,
    "rLat": 0.16,
    "rLon": 0.14,
    "rot": 0,
    "elevM": 660,
    "priority": 72
   },
   {
    "name": "Tagish Lake",
    "lat": 60.1,
    "lon": -134.45,
    "rLat": 0.18,
    "rLon": 0.16,
    "rot": 0,
    "elevM": 655,
    "priority": 72
   },
   {
    "name": "Aishihik Lake",
    "lat": 61.35,
    "lon": -137.0,
    "rLat": 0.3,
    "rLon": 0.13,
    "rot": 0.1,
    "elevM": 915,
    "priority": 76
   },
   {
    "name": "Frances Lake",
    "lat": 61.35,
    "lon": -129.6,
    "rLat": 0.22,
    "rLon": 0.28,
    "rot": 0,
    "elevM": 760,
    "priority": 72
   },
   {
    "name": "Kusawa Lake",
    "lat": 60.35,
    "lon": -136.3,
    "rLat": 0.12,
    "rLon": 0.3,
    "rot": 0.3,
    "elevM": 670,
    "priority": 70
   },
   {
    "name": "Dezadeash Lake",
    "lat": 60.55,
    "lon": -136.9,
    "rLat": 0.1,
    "rLon": 0.28,
    "rot": 0,
    "elevM": 810,
    "priority": 68
   },
   {
    "name": "Mayo Lake",
    "lat": 63.65,
    "lon": -135.95,
    "rLat": 0.1,
    "rLon": 0.22,
    "rot": 0,
    "elevM": 590,
    "priority": 66
   }
  ],
  "rivers": [
   {
    "name": "Yukon River",
    "lengthKm": 3185,
    "widthM": 700,
    "priority": 95,
    "points": [
     [
      60.17,
      -134.71
     ],
     [
      60.72,
      -135.06
     ],
     [
      61.25,
      -135.1
     ],
     [
      62.09,
      -136.29
     ],
     [
      62.82,
      -136.58
     ],
     [
      64.06,
      -139.43
     ],
     [
      64.6,
      -140.9
     ]
    ]
   },
   {
    "name": "Pelly River",
    "lengthKm": 530,
    "widthM": 350,
    "priority": 82,
    "points": [
     [
      61.98,
      -132.45
     ],
     [
      62.23,
      -133.35
     ],
     [
      62.6,
      -135.2
     ],
     [
      62.82,
      -136.58
     ]
    ]
   },
   {
    "name": "Stewart River",
    "lengthKm": 533,
    "widthM": 320,
    "priority": 80,
    "points": [
     [
      63.91,
      -135.31
     ],
     [
      63.59,
      -135.9
     ],
     [
      63.38,
      -136.68
     ],
     [
      63.3,
      -138.2
     ],
     [
      63.85,
      -139.35
     ]
    ]
   },
   {
    "name": "Klondike River",
    "lengthKm": 160,
    "widthM": 180,
    "priority": 78,
    "points": [
     [
      63.9,
      -137.8
     ],
     [
      64.05,
      -138.6
     ],
     [
      64.06,
      -139.4
     ]
    ]
   },
   {
    "name": "Liard River",
    "lengthKm": 1115,
    "widthM": 500,
    "priority": 84,
    "points": [
     [
      60.03,
      -128.87
     ],
     [
      60.06,
      -128.71
     ],
     [
      60.2,
      -127.5
     ],
     [
      60.5,
      -125.8
     ]
    ]
   },
   {
    "name": "Alsek River",
    "lengthKm": 386,
    "widthM": 450,
    "priority": 80,
    "points": [
     [
      60.75,
      -137.51
     ],
     [
      60.9,
      -138.2
     ],
     [
      61.1,
      -138.8
     ],
     [
      59.9,
      -139.6
     ]
    ]
   },
   {
    "name": "Porcupine River",
    "lengthKm": 721,
    "widthM": 400,
    "priority": 84,
    "points": [
     [
      66.8,
      -137.5
     ],
     [
      67.57,
      -139.84
     ],
     [
      67.8,
      -140.9
     ]
    ]
   },
   {
    "name": "Peel River",
    "lengthKm": 684,
    "widthM": 420,
    "priority": 80,
    "points": [
     [
      65.2,
      -136.2
     ],
     [
      66.2,
      -136.6
     ],
     [
      67.3,
      -135.8
     ],
     [
      68.2,
      -134.8
     ]
    ]
   },
   {
    "name": "Firth River",
    "lengthKm": 206,
    "widthM": 200,
    "priority": 72,
    "points": [
     [
      68.6,
      -139.8
     ],
     [
      69.2,
      -139.6
     ],
     [
      69.65,
      -139.55
     ]
    ]
   }
  ],
  "waterfalls": [],
  "summary": {
   "lakes": 10,
   "reservoirs": 2,
   "rivers": 9,
   "waterfalls": 0
  }
 },
 "placementSummary": {
  "total": 24,
  "inside": 24,
  "corrected": 0,
  "method": "simplified land-polygon + anchor-distance validation (modelled, not official polygon extraction)"
 },
 "roads": {
  "highways": [
   {
    "route": "1",
    "name": "Alaska Highway",
    "cls": "arterial",
    "widthM": 11,
    "km": 957,
    "paths": [
     [
      [
       60.0,
       -128.6
      ],
      [
       60.06,
       -128.71
      ],
      [
       60.02,
       -131.18
      ],
      [
       60.17,
       -132.73
      ],
      [
       60.48,
       -133.3
      ],
      [
       60.72,
       -135.06
      ],
      [
       60.85,
       -135.48
      ],
      [
       60.75,
       -137.51
      ],
      [
       61.26,
       -138.8
      ],
      [
       61.36,
       -139.02
      ],
      [
       62.38,
       -140.88
      ],
      [
       62.6,
       -141.0
      ]
     ]
    ]
   },
   {
    "route": "2",
    "name": "Klondike Highway",
    "cls": "arterial",
    "widthM": 11,
    "km": 658,
    "paths": [
     [
      [
       59.85,
       -135.1
      ],
      [
       60.17,
       -134.71
      ],
      [
       60.3,
       -134.27
      ],
      [
       60.72,
       -135.06
      ],
      [
       61.5,
       -135.9
      ],
      [
       62.09,
       -136.29
      ],
      [
       62.82,
       -136.58
      ],
      [
       63.38,
       -136.68
      ],
      [
       64.06,
       -139.43
      ]
     ]
    ]
   },
   {
    "route": "3",
    "name": "Haines Road",
    "cls": "collector",
    "widthM": 9,
    "km": 175,
    "paths": [
     [
      [
       60.75,
       -137.51
      ],
      [
       60.2,
       -136.9
      ],
      [
       59.9,
       -136.6
      ]
     ]
    ]
   },
   {
    "route": "4",
    "name": "Robert Campbell Highway",
    "cls": "collector",
    "widthM": 9,
    "km": 583,
    "paths": [
     [
      [
       60.06,
       -128.71
      ],
      [
       60.8,
       -129.6
      ],
      [
       61.35,
       -129.6
      ],
      [
       61.98,
       -132.45
      ],
      [
       62.23,
       -133.35
      ],
      [
       62.09,
       -136.29
      ]
     ]
    ]
   },
   {
    "route": "5",
    "name": "Dempster Highway",
    "cls": "collector",
    "widthM": 9,
    "km": 465,
    "paths": [
     [
      [
       64.02,
       -138.6
      ],
      [
       64.5,
       -138.3
      ],
      [
       65.3,
       -138.2
      ],
      [
       66.0,
       -137.2
      ],
      [
       66.6,
       -136.8
      ],
      [
       67.0,
       -136.2
      ]
     ]
    ]
   },
   {
    "route": "6",
    "name": "Canol Road",
    "cls": "local",
    "widthM": 8,
    "km": 357,
    "paths": [
     [
      [
       60.9,
       -133.6
      ],
      [
       61.5,
       -132.9
      ],
      [
       61.98,
       -132.45
      ],
      [
       62.4,
       -130.8
      ]
     ]
    ]
   },
   {
    "route": "9",
    "name": "Top of the World Highway",
    "cls": "collector",
    "widthM": 9,
    "km": 105,
    "paths": [
     [
      [
       64.06,
       -139.5
      ],
      [
       64.1,
       -140.2
      ],
      [
       64.08,
       -141.0
      ]
     ]
    ]
   },
   {
    "route": "10",
    "name": "Nahanni Range Road",
    "cls": "local",
    "widthM": 8,
    "km": 234,
    "paths": [
     [
      [
       60.06,
       -128.71
      ],
      [
       60.6,
       -128.2
      ],
      [
       61.2,
       -127.6
      ]
     ]
    ]
   },
   {
    "route": "11",
    "name": "Silver Trail",
    "cls": "local",
    "widthM": 8,
    "km": 110,
    "paths": [
     [
      [
       63.38,
       -136.68
      ],
      [
       63.59,
       -135.9
      ],
      [
       63.91,
       -135.31
      ]
     ]
    ]
   }
  ],
  "streets": [
   {
    "name": "Main Street",
    "city": "Whitehorse",
    "cls": "local",
    "widthM": 10,
    "range": [
     200,
     500
    ],
    "paths": [
     [
      [
       60.718,
       -135.062
      ],
      [
       60.723,
       -135.048
      ]
     ]
    ]
   },
   {
    "name": "2nd Avenue",
    "city": "Whitehorse",
    "cls": "local",
    "widthM": 10,
    "range": [
     100,
     500
    ],
    "paths": [
     [
      [
       60.714,
       -135.058
      ],
      [
       60.728,
       -135.052
      ]
     ]
    ]
   },
   {
    "name": "4th Avenue",
    "city": "Whitehorse",
    "cls": "collector",
    "widthM": 11,
    "range": [
     100,
     500
    ],
    "paths": [
     [
      [
       60.714,
       -135.064
      ],
      [
       60.729,
       -135.058
      ]
     ]
    ]
   },
   {
    "name": "Range Road",
    "city": "Whitehorse",
    "cls": "collector",
    "widthM": 11,
    "paths": [
     [
      [
       60.72,
       -135.07
      ],
      [
       60.75,
       -135.09
      ]
     ]
    ]
   },
   {
    "name": "Front Street",
    "city": "Dawson City",
    "cls": "local",
    "widthM": 10,
    "paths": [
     [
      [
       64.058,
       -139.438
      ],
      [
       64.066,
       -139.426
      ]
     ]
    ]
   },
   {
    "name": "King Street",
    "city": "Dawson City",
    "cls": "local",
    "widthM": 9,
    "paths": [
     [
      [
       64.056,
       -139.434
      ],
      [
       64.064,
       -139.422
      ]
     ]
    ]
   },
   {
    "name": "Queen Street",
    "city": "Dawson City",
    "cls": "local",
    "widthM": 9,
    "paths": [
     [
      [
       64.055,
       -139.43
      ],
      [
       64.063,
       -139.418
      ]
     ]
    ]
   },
   {
    "name": "Franklin Street",
    "city": "Watson Lake",
    "cls": "local",
    "widthM": 9,
    "paths": [
     [
      [
       60.06,
       -128.722
      ],
      [
       60.066,
       -128.706
      ]
     ]
    ]
   },
   {
    "name": "Haines Road",
    "city": "Haines Junction",
    "cls": "local",
    "widthM": 9,
    "paths": [
     [
      [
       60.75,
       -137.522
      ],
      [
       60.758,
       -137.498
      ]
     ]
    ]
   }
  ],
  "summary": {
   "routes": 9,
   "highwayKm": 3634,
   "streets": 9,
   "heldStreetsMatched": 9
  }
 },
 "rail": {
  "lines": [
   {
    "operator": "White Pass & Yukon Route",
    "label": "White Pass & Yukon Route (heritage)",
    "cls": "Main",
    "paths": [
     [
      [
       59.85,
       -134.98
      ],
      [
       60.05,
       -134.8
      ],
      [
       60.177,
       -134.708
      ]
     ]
    ]
   }
  ],
  "stations": [
   {
    "name": "Carcross",
    "lat": 60.177,
    "lon": -134.708,
    "type": "Passenger Station",
    "users": [
     "White Pass & Yukon Route"
    ]
   }
  ],
  "services": [
   {
    "name": "White Pass heritage train (seasonal, modelled)",
    "speedKmh": 32,
    "cars": 6,
    "color": "#f5c542",
    "kind": "passenger",
    "path": [
     [
      59.85,
      -134.98
     ],
     [
      60.05,
      -134.8
     ],
     [
      60.177,
      -134.708
     ]
    ]
   }
  ],
  "summary": {
   "trackSegmentsFetched": 1,
   "trackKm": 40,
   "mainKm": 40,
   "subdivisions": [
    "White Pass"
   ],
   "stations": 1,
   "passengerStations": 1,
   "mixedStations": 0,
   "freightStations": 0
  }
 },
 "extraLayers": [
  {
   "id": "crossings",
   "color": "#39c2d7",
   "markers": [
    {
     "lat": 60.168,
     "lon": -132.725,
     "w": 14,
     "d": 584,
     "h": 10,
     "color": "#d8dee6",
     "wrap": "bridge-steel"
    },
    {
     "lat": 60.715,
     "lon": -135.045,
     "w": 14,
     "d": 200,
     "h": 10,
     "color": "#d8dee6",
     "wrap": "bridge-steel"
    },
    {
     "lat": 64.055,
     "lon": -139.4,
     "w": 14,
     "d": 250,
     "h": 10,
     "color": "#d8dee6",
     "wrap": "bridge-steel"
    },
    {
     "lat": 63.383,
     "lon": -136.683,
     "w": 14,
     "d": 300,
     "h": 10,
     "color": "#d8dee6",
     "wrap": "bridge-steel"
    },
    {
     "lat": 60.063,
     "lon": -128.7,
     "w": 14,
     "d": 300,
     "h": 10,
     "color": "#d8dee6",
     "wrap": "bridge-steel"
    },
    {
     "lat": 62.093,
     "lon": -136.292,
     "w": 14,
     "d": 250,
     "h": 10,
     "color": "#d8dee6",
     "wrap": "bridge-steel"
    },
    {
     "lat": 64.06,
     "lon": -139.445,
     "w": 180,
     "d": 90,
     "h": 16,
     "color": "#1d7fb8",
     "wrap": "ferry-terminal"
    },
    {
     "lat": 60.715,
     "lon": -135.04,
     "w": 140,
     "d": 90,
     "h": 14,
     "color": "#8a6d3b",
     "wrap": "sealift-beach"
    }
   ],
   "lines": [
    {
     "points": [
      [
       64.06,
       -139.432
      ],
      [
       64.062,
       -139.5
      ]
     ],
     "color": "#39c2d7",
     "lift": 4,
     "opacity": 0.55,
     "wrap": "ferry-route"
    }
   ],
   "labels": [
    {
     "lat": 60.168,
     "lon": -132.725,
     "text": "Nisutlin Bay Bridge (Teslin, 584 m)",
     "sub": "bridge",
     "priority": 86,
     "lift": 70
    },
    {
     "lat": 60.715,
     "lon": -135.045,
     "text": "Robert Campbell Bridge (Whitehorse)",
     "sub": "bridge",
     "priority": 86,
     "lift": 70
    },
    {
     "lat": 64.055,
     "lon": -139.4,
     "text": "Klondike River Bridge (Dawson)",
     "sub": "bridge",
     "priority": 86,
     "lift": 70
    },
    {
     "lat": 63.383,
     "lon": -136.683,
     "text": "Stewart River Bridge",
     "sub": "bridge",
     "priority": 86,
     "lift": 70
    },
    {
     "lat": 60.063,
     "lon": -128.7,
     "text": "Liard River Bridge (Watson Lake)",
     "sub": "bridge",
     "priority": 86,
     "lift": 70
    },
    {
     "lat": 62.093,
     "lon": -136.292,
     "text": "Pelly River Bridge (Carmacks)",
     "sub": "bridge",
     "priority": 86,
     "lift": 70
    },
    {
     "lat": 64.06,
     "lon": -139.445,
     "text": "Dawson ferry landing",
     "sub": "ferry terminal",
     "priority": 80,
     "lift": 60
    },
    {
     "lat": 60.715,
     "lon": -135.04,
     "text": "Whitehorse river landing (SS Klondike)",
     "sub": "river landing — Yukon has no ocean port; tidewater via Haines/Skagway, Alaska",
     "priority": 84,
     "lift": 70
    }
   ],
   "movers": [
    {
     "points": [
      [
       64.06,
       -139.432
      ],
      [
       64.062,
       -139.5
      ]
     ],
     "speedKmh": 16.592891350473913,
     "w": 28,
     "d": 110,
     "h": 18,
     "lift": 10,
     "color": "#eaf6ff",
     "wrap": "ferry-hull",
     "label": "George Black Ferry (Dawson, free, seasonal)",
     "sub": "Government of Yukon · modelled, not live",
     "maxAlt": 900000
    }
   ]
  },
  {
   "id": "utilities",
   "color": "#f5c542",
   "markers": [
    {
     "lat": 60.694,
     "lon": -135.04,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "generating-dam"
    },
    {
     "lat": 61.035,
     "lon": -137.053,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "generating-dam"
    },
    {
     "lat": 63.657,
     "lon": -135.918,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "generating-dam"
    },
    {
     "lat": 60.723,
     "lon": -135.185,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "generating-dam"
    },
    {
     "lat": 60.748,
     "lon": -135.226,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 60.063,
     "lon": -128.715,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 67.569,
     "lon": -139.838,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 62.381,
     "lon": -140.878,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 61.357,
     "lon": -139.024,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 60.72,
     "lon": -135.06,
     "w": 110,
     "d": 80,
     "h": 18,
     "color": "#e86a92",
     "wrap": "substation"
    },
    {
     "lat": 62.09,
     "lon": -136.29,
     "w": 110,
     "d": 80,
     "h": 18,
     "color": "#e86a92",
     "wrap": "substation"
    },
    {
     "lat": 64.03,
     "lon": -139.35,
     "w": 110,
     "d": 80,
     "h": 18,
     "color": "#e86a92",
     "wrap": "substation"
    },
    {
     "lat": 60.7,
     "lon": -135.03,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 64.05,
     "lon": -139.42,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 67.57,
     "lon": -139.84,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 60.17,
     "lon": -132.73,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 62.35,
     "lon": -133.37,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 63.91,
     "lon": -135.31,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 63.85,
     "lon": -135.75,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 66.5,
     "lon": -138.5,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    }
   ],
   "lines": [
    {
     "points": [
      [
       61.035,
       -137.053
      ],
      [
       60.75,
       -137.51
      ],
      [
       60.72,
       -135.06
      ]
     ],
     "color": "#ffdf6b",
     "lift": 55,
     "opacity": 0.8,
     "wrap": "transmission-line"
    },
    {
     "points": [
      [
       60.72,
       -135.06
      ],
      [
       62.09,
       -136.29
      ],
      [
       62.82,
       -136.58
      ],
      [
       63.38,
       -136.68
      ],
      [
       63.59,
       -135.9
      ],
      [
       64.06,
       -139.43
      ]
     ],
     "color": "#ffdf6b",
     "lift": 55,
     "opacity": 0.8,
     "wrap": "transmission-line"
    },
    {
     "points": [
      [
       62.09,
       -136.29
      ],
      [
       62.23,
       -133.35
      ]
     ],
     "color": "#ffdf6b",
     "lift": 55,
     "opacity": 0.8,
     "wrap": "transmission-line"
    },
    {
     "points": [
      [
       63.59,
       -135.9
      ],
      [
       63.91,
       -135.31
      ]
     ],
     "color": "#ffdf6b",
     "lift": 55,
     "opacity": 0.8,
     "wrap": "transmission-line"
    },
    {
     "points": [
      [
       60.7,
       -135.03
      ],
      [
       60.72,
       -135.06
      ]
     ],
     "color": "#39c2d7",
     "lift": -45,
     "opacity": 0.7,
     "wrap": "pipe-line"
    }
   ],
   "labels": [
    {
     "lat": 60.694,
     "lon": -135.04,
     "text": "Whitehorse Rapids Hydro",
     "sub": "40 MW · Yukon Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 61.035,
     "lon": -137.053,
     "text": "Aishihik Hydro",
     "sub": "37 MW · Yukon Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 63.657,
     "lon": -135.918,
     "text": "Mayo Hydro",
     "sub": "15 MW · Yukon Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 60.723,
     "lon": -135.185,
     "text": "Fish Lake Hydro",
     "sub": "1.3 MW · ATCO Electric Yukon",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 60.748,
     "lon": -135.226,
     "text": "Haeckel Hill Wind",
     "sub": "0.8 MW · Yukon Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 60.063,
     "lon": -128.715,
     "text": "Watson Lake Diesel",
     "sub": "6.4 MW · ATCO Electric Yukon",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 67.569,
     "lon": -139.838,
     "text": "Old Crow Diesel",
     "sub": "2.1 MW · ATCO Electric Yukon",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 62.381,
     "lon": -140.878,
     "text": "Beaver Creek Diesel",
     "sub": "1.1 MW · ATCO Electric Yukon",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 61.357,
     "lon": -139.024,
     "text": "Burwash Landing Diesel",
     "sub": "0.9 MW · ATCO Electric Yukon",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 60.72,
     "lon": -135.06,
     "text": "Whitehorse Substation",
     "sub": "138/69 kV",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 62.09,
     "lon": -136.29,
     "text": "Carmacks Substation",
     "sub": "138 kV",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 64.03,
     "lon": -139.35,
     "text": "Dawson Callison Substation",
     "sub": "138 kV",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 60.7,
     "lon": -135.03,
     "text": "Whitehorse water treatment + sewage lagoon",
     "sub": "treated water / lagoon",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 64.05,
     "lon": -139.42,
     "text": "Dawson water + sewage treatment",
     "sub": "treated water",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 67.57,
     "lon": -139.84,
     "text": "Old Crow trucked water / sewage",
     "sub": "trucked delivery, honey-bucket history named honestly",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 60.17,
     "lon": -132.73,
     "text": "Teslin water treatment",
     "sub": "treated water",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 62.35,
     "lon": -133.37,
     "text": "Faro mine (Anvil, closed, remediation)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 63.91,
     "lon": -135.31,
     "text": "Keno Hill silver mines",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 63.85,
     "lon": -135.75,
     "text": "Eagle Gold mine",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 66.5,
     "lon": -138.5,
     "text": "Permafrost (discontinuous, north Yukon)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 60.75,
     "lon": -137.51,
     "text": "Aishihik–Whitehorse (modelled corridor)",
     "sub": "138 kV modelled corridor",
     "priority": 66,
     "lift": 90
    },
    {
     "lat": 63.38,
     "lon": -136.68,
     "text": "Whitehorse–Carmacks–Pelly–Stewart–Mayo–Dawson (modelled)",
     "sub": "138 kV modelled corridor",
     "priority": 66,
     "lift": 90
    },
    {
     "lat": 62.23,
     "lon": -133.35,
     "text": "Carmacks–Faro (modelled)",
     "sub": "69 kV modelled corridor",
     "priority": 66,
     "lift": 90
    },
    {
     "lat": 63.91,
     "lon": -135.31,
     "text": "Mayo–Keno City (modelled)",
     "sub": "25 kV modelled corridor",
     "priority": 66,
     "lift": 90
    }
   ],
   "movers": []
  },
  {
   "id": "built",
   "color": "#e8e4d8",
   "markers": [
    {
     "lat": 60.715,
     "lon": -135.04,
     "w": 70,
     "d": 70,
     "h": 18,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 60.716,
     "lon": -135.053,
     "w": 70,
     "d": 70,
     "h": 15,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 64.062,
     "lon": -139.43,
     "w": 70,
     "d": 70,
     "h": 12,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 63.945,
     "lon": -139.325,
     "w": 70,
     "d": 70,
     "h": 20,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 60.063,
     "lon": -128.71,
     "w": 70,
     "d": 70,
     "h": 6,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 60.67,
     "lon": -135.03,
     "w": 70,
     "d": 70,
     "h": 30,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 60.71258538412133,
     "lon": -135.08186758806409,
     "w": 16.86586115974933,
     "d": 21.836891498416662,
     "h": 6.964148452426606,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71752248043664,
     "lon": -135.10129494759605,
     "w": 30.34512734413147,
     "d": 31.71556459646672,
     "h": 9.756625907349846,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72297115067251,
     "lon": -135.0489682517121,
     "w": 15.55450666602701,
     "d": 22.415055019780993,
     "h": 6.573318024853873,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.739077930254744,
     "lon": -135.05844828718006,
     "w": 31.511030601337552,
     "d": 18.23763256985694,
     "h": 5.055183039685579,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72415429065175,
     "lon": -135.07642005028484,
     "w": 20.571337685920298,
     "d": 14.456197276711464,
     "h": 32.99297780265174,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72497027845175,
     "lon": -135.08102684138206,
     "w": 20.05870746448636,
     "d": 34.05612143035978,
     "h": 6.668862630946095,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73887814255289,
     "lon": -135.0339564659586,
     "w": 23.798752467148006,
     "d": 33.47931271977723,
     "h": 5.080626923950989,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72570091376715,
     "lon": -135.07209428066534,
     "w": 22.28051549755037,
     "d": 28.00571805331856,
     "h": 43.72404580923827,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71666116825343,
     "lon": -135.0508688422386,
     "w": 15.000494052655995,
     "d": 23.63784957304597,
     "h": 5.008256736490965,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.69876162714397,
     "lon": -135.0551363659753,
     "w": 15.990610398352146,
     "d": 21.437242622487247,
     "h": 8.531355649103647,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70710994430354,
     "lon": -135.05414784659993,
     "w": 17.115694775246084,
     "d": 25.251028498634696,
     "h": 5.287434125598686,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71980191898446,
     "lon": -135.08731877903486,
     "w": 31.789785170927644,
     "d": 17.39371216762811,
     "h": 40.85734698955815,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.727544487497056,
     "lon": -135.0828139527191,
     "w": 21.429690771736205,
     "d": 20.24684339016676,
     "h": 8.934847153837858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.717697366014654,
     "lon": -135.02020079668924,
     "w": 19.43828048929572,
     "d": 34.52401396539062,
     "h": 33.017921979822134,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.69801607690951,
     "lon": -135.06226091438634,
     "w": 30.45607917290181,
     "d": 26.22426382638514,
     "h": 22.085033499801646,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71468346684063,
     "lon": -135.04985744082487,
     "w": 24.23939828388393,
     "d": 31.892880209721625,
     "h": 9.325652034514352,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73215033042423,
     "lon": -135.05431681545556,
     "w": 18.602771875448525,
     "d": 23.81481496617198,
     "h": 13.691595797061941,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71340210208155,
     "lon": -135.0386628555562,
     "w": 32.87190683186054,
     "d": 31.177886608056724,
     "h": 10.568057868138578,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70810641528541,
     "lon": -135.05582130114,
     "w": 17.33933105226606,
     "d": 32.27761691622436,
     "h": 42.05187735038122,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73672151236187,
     "lon": -135.04419653142315,
     "w": 31.425631882622838,
     "d": 34.232478809542954,
     "h": 7.159142508166775,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73079398209452,
     "lon": -135.04009151771652,
     "w": 25.883652807213366,
     "d": 21.047121852636337,
     "h": 9.325195021057375,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.735686916880574,
     "lon": -135.05885936223657,
     "w": 22.74228459969163,
     "d": 35.88856182154268,
     "h": 24.229639530972324,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.726477061705275,
     "lon": -135.05295893638464,
     "w": 17.63309663068503,
     "d": 30.51919342763722,
     "h": 5.020967948446749,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.730089144855796,
     "lon": -135.0650906452328,
     "w": 19.792483350262046,
     "d": 33.42296882066876,
     "h": 5.116858420271195,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.74454354013185,
     "lon": -135.04616265396086,
     "w": 17.92843956220895,
     "d": 21.9588292427361,
     "h": 28.59776010590239,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70708086689157,
     "lon": -135.08503742800946,
     "w": 32.980082623660564,
     "d": 16.569157014600933,
     "h": 8.15840916551258,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70446882361731,
     "lon": -135.07138383330732,
     "w": 35.50856521632522,
     "d": 24.291733419522643,
     "h": 9.930461795847599,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73846446471047,
     "lon": -135.08065330287266,
     "w": 30.20632860995829,
     "d": 20.568759460933506,
     "h": 31.734745899448086,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72867580719371,
     "lon": -135.0936077072526,
     "w": 19.439579077996314,
     "d": 32.9521025493741,
     "h": 13.437554975697823,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71226542767302,
     "lon": -135.07834931434974,
     "w": 19.499017219990492,
     "d": 18.777152999304235,
     "h": 7.186563064105828,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73578406166083,
     "lon": -135.07114770931815,
     "w": 14.634072723798454,
     "d": 31.15039455331862,
     "h": 6.907542697411627,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73352393929289,
     "lon": -135.06151616150518,
     "w": 23.265736578032374,
     "d": 16.012983703054488,
     "h": 11.364139261199274,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.69791175732129,
     "lon": -135.0465452761663,
     "w": 35.5645408751443,
     "d": 23.14750623330474,
     "h": 10.0097227196309,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.698866646226534,
     "lon": -135.07286504333135,
     "w": 21.01543226838112,
     "d": 20.423622506670654,
     "h": 18.872174780987727,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71373652540556,
     "lon": -135.06242412436802,
     "w": 22.66948643978685,
     "d": 14.6256915461272,
     "h": 5.126501162335549,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71697919785851,
     "lon": -135.10062050963933,
     "w": 17.95893986709416,
     "d": 15.376804915256798,
     "h": 5.000251284602206,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.74310473289868,
     "lon": -135.0648553372485,
     "w": 34.50152994785458,
     "d": 15.281708881258965,
     "h": 18.851097570064006,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71336093759086,
     "lon": -135.05269077974515,
     "w": 16.496785540133715,
     "d": 15.033239952288568,
     "h": 12.50507956447669,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71911529175609,
     "lon": -135.06683579973634,
     "w": 20.123871038667858,
     "d": 29.584091873839498,
     "h": 5.142467403053093,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.733123405299374,
     "lon": -135.03841158097336,
     "w": 22.48146173916757,
     "d": 29.05575475189835,
     "h": 47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72034934985639,
     "lon": -135.02655586398424,
     "w": 33.87473090458661,
     "d": 25.4840945340693,
     "h": 5.996859004315378,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71535033449734,
     "lon": -135.09245727895518,
     "w": 18.55154127627611,
     "d": 28.61757245194167,
     "h": 5.000070516828598,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72553933718622,
     "lon": -135.0838501884744,
     "w": 29.638935848139226,
     "d": 35.99876772426069,
     "h": 43.248867526025016,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71593370307458,
     "lon": -135.03202786703082,
     "w": 15.026399308815598,
     "d": 24.73560229409486,
     "h": 24.373967991121194,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71652815204466,
     "lon": -135.10331476605714,
     "w": 23.441583358682692,
     "d": 27.244780264794827,
     "h": 5.1088109190359825,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.716886350086895,
     "lon": -135.0506810164822,
     "w": 17.072969015687704,
     "d": 28.22415208723396,
     "h": 14.094852142499876,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.718532403067535,
     "lon": -135.04810308862164,
     "w": 14.760763364844024,
     "d": 34.94300420023501,
     "h": 15.077698409569667,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.7316525232683,
     "lon": -135.03128559726858,
     "w": 23.359862996265292,
     "d": 33.49025444034487,
     "h": 10.413601813321298,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73169942330378,
     "lon": -135.01467641457864,
     "w": 17.694588568992913,
     "d": 15.88654000684619,
     "h": 5.85365942712078,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73920454133637,
     "lon": -135.05830120137063,
     "w": 14.44934867322445,
     "d": 21.22382942121476,
     "h": 27.866954760829987,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.7134961100382,
     "lon": -135.05009061372138,
     "w": 20.26231901999563,
     "d": 25.618763772770762,
     "h": 5.65714518381534,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70928657534735,
     "lon": -135.07565512061453,
     "w": 32.994072230532765,
     "d": 31.024187547154725,
     "h": 18.156873755371386,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72845153511401,
     "lon": -135.0886750457334,
     "w": 14.920147330500185,
     "d": 18.853134632110596,
     "h": 10.210270475018467,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.724240587158526,
     "lon": -135.03390331684122,
     "w": 30.653081867843866,
     "d": 17.398908264003694,
     "h": 47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.732074245219856,
     "lon": -135.07410133371425,
     "w": 15.079242195002735,
     "d": 19.23290698416531,
     "h": 20.088539411024485,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71431121741236,
     "lon": -135.01708984872565,
     "w": 14.770607402548194,
     "d": 30.621910319663584,
     "h": 6.663826690500094,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73995949956843,
     "lon": -135.04820617627414,
     "w": 24.276929114945233,
     "d": 18.126548279076815,
     "h": 22.77703544987578,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72527259310421,
     "lon": -135.09851481031444,
     "w": 33.52120950073004,
     "d": 20.894561688415706,
     "h": 5.210942583257686,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73625448542806,
     "lon": -135.02584472873374,
     "w": 33.92141848709434,
     "d": 26.53356940113008,
     "h": 37.417986744850495,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.728043724100594,
     "lon": -135.01319490333637,
     "w": 21.666318068280816,
     "d": 21.36695795226842,
     "h": 28.430464060978416,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.707748647797516,
     "lon": -135.0820768987739,
     "w": 25.45627246145159,
     "d": 26.08563093096018,
     "h": 7.829740913919096,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70669311941761,
     "lon": -135.01736857352728,
     "w": 24.539835583418608,
     "d": 32.09602929558605,
     "h": 5.290403007366203,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.720267626126976,
     "lon": -135.01108749384858,
     "w": 14.62283322494477,
     "d": 34.81919481791556,
     "h": 47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71815217169305,
     "lon": -135.0258140048278,
     "w": 29.634387401863933,
     "d": 34.19291751924902,
     "h": 11.096826408511465,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71068005534796,
     "lon": -135.02372499717356,
     "w": 22.487116617150605,
     "d": 17.11864724382758,
     "h": 7.882667340519232,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.7158460049312,
     "lon": -135.08865911473225,
     "w": 15.444957315921783,
     "d": 28.49409573059529,
     "h": 5.79909883084593,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73439573220828,
     "lon": -135.02177949791172,
     "w": 15.292206234298646,
     "d": 23.232724709436297,
     "h": 13.01826267850509,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.733874309186085,
     "lon": -135.07618549182374,
     "w": 22.293052898719907,
     "d": 35.32898461539298,
     "h": 5.008086377113198,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.718266496611164,
     "lon": -135.04720804204652,
     "w": 34.24796442780644,
     "d": 22.30223162472248,
     "h": 5.076955043661896,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.736550100210394,
     "lon": -135.08556538623424,
     "w": 15.952201414853334,
     "d": 14.601350448094308,
     "h": 5.001407583409925,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.698312576016555,
     "lon": -135.05759903942283,
     "w": 32.32690785359591,
     "d": 32.15344393439591,
     "h": 31.677992985602504,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.735555820886816,
     "lon": -135.0255628483856,
     "w": 16.274483328685164,
     "d": 17.702551246620715,
     "h": 5.313096065490827,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71821279296759,
     "lon": -135.0174974347309,
     "w": 29.24837647844106,
     "d": 23.459249559789896,
     "h": 5.005352988899286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70450524135888,
     "lon": -135.0410666175919,
     "w": 31.927966691553593,
     "d": 21.981728727929294,
     "h": 5.0346118863085785,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73182456064136,
     "lon": -135.08626431331686,
     "w": 15.352656199596822,
     "d": 27.49898268841207,
     "h": 16.5454283841375,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73862620456662,
     "lon": -135.05006681062193,
     "w": 21.046311939135194,
     "d": 33.86132497061044,
     "h": 11.274826843375198,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72319634696507,
     "lon": -135.08716306662498,
     "w": 21.242496483959258,
     "d": 19.90806519240141,
     "h": 5.7806427408552015,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72909321422457,
     "lon": -135.0445812898296,
     "w": 18.314472880214453,
     "d": 17.45583394076675,
     "h": 5.727764400814074,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71339212322613,
     "lon": -135.06063125588142,
     "w": 26.151495683006942,
     "d": 15.749974707141519,
     "h": 23.872402297886357,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.7356343252256,
     "lon": -135.04127848871707,
     "w": 26.018325908109546,
     "d": 34.97747928742319,
     "h": 46.08222939611825,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73625091431751,
     "lon": -135.04437712431917,
     "w": 25.23710792977363,
     "d": 14.215715151280165,
     "h": 9.5145491327552,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.706635198491874,
     "lon": -135.02273196138418,
     "w": 28.12121571600437,
     "d": 18.544541063718498,
     "h": 9.695789802582972,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.699571283928385,
     "lon": -135.0611335405775,
     "w": 15.640556774102151,
     "d": 18.509871719405055,
     "h": 6.741318256670544,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71610472876956,
     "lon": -135.08760171985722,
     "w": 30.746812047436833,
     "d": 29.496335280127823,
     "h": 15.207878364668824,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71045685070429,
     "lon": -135.01663942320098,
     "w": 24.456721962429583,
     "d": 26.26748862862587,
     "h": 39.168448221608074,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73303680349708,
     "lon": -135.01785743558565,
     "w": 17.79532826319337,
     "d": 22.21338144596666,
     "h": 21.950661928373684,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73450311187546,
     "lon": -135.03148212678627,
     "w": 23.96409701835364,
     "d": 32.41241415031254,
     "h": 7.059051228558532,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72778196730006,
     "lon": -135.02434158607858,
     "w": 35.04905875585973,
     "d": 29.99207450542599,
     "h": 44.380855955540746,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71926972571881,
     "lon": -135.08014395663173,
     "w": 21.828196530230343,
     "d": 35.965413708239794,
     "h": 23.702429221851787,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.738726160891595,
     "lon": -135.03690208996687,
     "w": 34.28334849327803,
     "d": 23.980208824388683,
     "h": 19.821753413281773,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.711467613822556,
     "lon": -135.0626220306383,
     "w": 35.761323302052915,
     "d": 23.189258074387908,
     "h": 6.719514715473039,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73565057236356,
     "lon": -135.0850835005202,
     "w": 26.84051422215998,
     "d": 15.792983134277165,
     "h": 5.46403414341781,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.69837947729435,
     "lon": -135.05283058739712,
     "w": 18.547386773861945,
     "d": 29.86814994364977,
     "h": 5.235412595387844,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70981992307095,
     "lon": -135.05522614747727,
     "w": 24.09689311310649,
     "d": 19.448646589182317,
     "h": 15.859843668448857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71977478185711,
     "lon": -135.02044410593413,
     "w": 31.67249536793679,
     "d": 35.71025841869414,
     "h": 17.725654208023236,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.732806037781685,
     "lon": -135.07284172758466,
     "w": 16.50710087828338,
     "d": 17.938727342523634,
     "h": 33.155741312713644,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.727870814304204,
     "lon": -135.01588466450406,
     "w": 15.290326667018235,
     "d": 30.08478718623519,
     "h": 5.00548436499746,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72160795570211,
     "lon": -135.08877913957895,
     "w": 33.694737643003464,
     "d": 23.32981629949063,
     "h": 5.161487728537463,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.734892846461555,
     "lon": -135.0436491788957,
     "w": 18.145810580812395,
     "d": 28.808908415958285,
     "h": 16.923349689446603,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71711226882606,
     "lon": -135.05079595328303,
     "w": 23.625186102464795,
     "d": 26.032159951515496,
     "h": 17.12781580011402,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.711747807949465,
     "lon": -135.0675401038853,
     "w": 32.631441907025874,
     "d": 16.735050663352013,
     "h": 5.0815697851303465,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.736701889179734,
     "lon": -135.0231145613314,
     "w": 19.49380274489522,
     "d": 20.014847449027002,
     "h": 11.373291972184315,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.7347242744356,
     "lon": -135.0540202566348,
     "w": 26.60756994318217,
     "d": 22.70543530769646,
     "h": 13.16136174337564,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70610097016544,
     "lon": -135.05149740797415,
     "w": 20.84170917235315,
     "d": 21.54815831873566,
     "h": 29.149599740931563,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72979498729748,
     "lon": -135.08597239832574,
     "w": 26.231294055469334,
     "d": 18.288412306457758,
     "h": 21.86455632949442,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70417564002759,
     "lon": -135.0347347853068,
     "w": 14.82154680043459,
     "d": 34.76066848170012,
     "h": 36.39088490424312,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.734957207349105,
     "lon": -135.07548311929636,
     "w": 18.05812536086887,
     "d": 35.84005229733884,
     "h": 40.53305180800633,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72813198723931,
     "lon": -135.0961414436085,
     "w": 26.72696446813643,
     "d": 35.16199347842485,
     "h": 7.4445558803239775,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.74223989025069,
     "lon": -135.056400374396,
     "w": 23.3563559288159,
     "d": 17.094608329236507,
     "h": 5.000000061943938,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.733529519274846,
     "lon": -135.06731359727544,
     "w": 26.122264739125967,
     "d": 19.551579057238996,
     "h": 5.763923098137436,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.7055450668872,
     "lon": -135.08431510914116,
     "w": 14.156108158640563,
     "d": 24.92886675335467,
     "h": 47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72249773158279,
     "lon": -135.0414495758704,
     "w": 22.41254092566669,
     "d": 26.659730532206595,
     "h": 5.237149904282241,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.719472614925486,
     "lon": -135.02455952012417,
     "w": 26.293318239040673,
     "d": 32.418063055723906,
     "h": 17.50022721548124,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73604804158475,
     "lon": -135.04434867397822,
     "w": 31.72979311645031,
     "d": 28.69910356681794,
     "h": 28.52081020243029,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.738251336314434,
     "lon": -135.08186453370325,
     "w": 16.853438845835626,
     "d": 31.05494466237724,
     "h": 5.308576190608085,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.742318447546914,
     "lon": -135.03610558755923,
     "w": 15.826917739585042,
     "d": 34.99316028971225,
     "h": 33.87223042039895,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72077240231021,
     "lon": -135.09828220912294,
     "w": 31.22042748425156,
     "d": 28.28871899843216,
     "h": 42.36125758241155,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71956244270883,
     "lon": -135.06138422441518,
     "w": 27.519121441990137,
     "d": 26.24262589868158,
     "h": 24.709992326418934,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.741091074988994,
     "lon": -135.05648547503762,
     "w": 15.64361813198775,
     "d": 19.607031332328916,
     "h": 5.129276516872825,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72102858226422,
     "lon": -135.07171765958873,
     "w": 16.341216316446662,
     "d": 23.041762159205973,
     "h": 5.182357269154569,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71640177784363,
     "lon": -135.0707009454592,
     "w": 16.098355089314282,
     "d": 30.48177318647504,
     "h": 5.488846062914321,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.719683303257284,
     "lon": -135.07495358481998,
     "w": 30.74940975755453,
     "d": 20.213305453769863,
     "h": 5.001105720766892,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.706939398337184,
     "lon": -135.09198218683798,
     "w": 18.48579919245094,
     "d": 34.878428345546126,
     "h": 38.01369628526892,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72152702504394,
     "lon": -135.05257495217936,
     "w": 23.637608477845788,
     "d": 18.644198288209736,
     "h": 47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.716044043890264,
     "lon": -135.04346579581656,
     "w": 26.143097796477377,
     "d": 33.938819743692875,
     "h": 38.53127654302088,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73378252048344,
     "lon": -135.09754097058325,
     "w": 30.410912465304136,
     "d": 19.823774411343038,
     "h": 18.426632492842717,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72052445491248,
     "lon": -135.09085828899603,
     "w": 31.467141184024513,
     "d": 25.13852676190436,
     "h": 6.789863141024063,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.74324531329147,
     "lon": -135.0758182444704,
     "w": 35.61288091354072,
     "d": 20.461838954128325,
     "h": 6.53274182860379,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.7180366006723,
     "lon": -135.03719003170062,
     "w": 34.44340930599719,
     "d": 18.942898716777563,
     "h": 9.959636528168039,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71670701382614,
     "lon": -135.02396005372663,
     "w": 15.38830840587616,
     "d": 26.646116244606674,
     "h": 47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70630788977551,
     "lon": -135.0654183529312,
     "w": 33.265944010578096,
     "d": 24.989496571943164,
     "h": 6.057783978098896,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72946343322312,
     "lon": -135.09339246401703,
     "w": 25.129655884578824,
     "d": 28.236819204874337,
     "h": 17.67367129962221,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72459711802188,
     "lon": -135.01748176290957,
     "w": 14.285263166762888,
     "d": 31.35995115339756,
     "h": 5.3112166889319035,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72011893338308,
     "lon": -135.08537400624408,
     "w": 24.75293718650937,
     "d": 17.84062548633665,
     "h": 42.665358027981114,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71924064769394,
     "lon": -135.04327223710675,
     "w": 23.47806433867663,
     "d": 28.820632399991155,
     "h": 5.013924151614059,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73302267786586,
     "lon": -135.07301470733046,
     "w": 22.427768176421523,
     "d": 18.00712674949318,
     "h": 47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.709718822867714,
     "lon": -135.09873767064286,
     "w": 32.74584691692144,
     "d": 29.259180430322886,
     "h": 20.883204506083146,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.714962610116594,
     "lon": -135.03023223305422,
     "w": 21.4964417591691,
     "d": 22.497848744504154,
     "h": 6.23387143591355,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71084294501812,
     "lon": -135.01839711537426,
     "w": 14.869112863205373,
     "d": 22.172855457291007,
     "h": 6.049883727585092,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71632158836427,
     "lon": -135.01402559876914,
     "w": 33.008298302069306,
     "d": 23.841221098788083,
     "h": 46.38402901039522,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.720866531895844,
     "lon": -135.05125522705413,
     "w": 32.11958747450262,
     "d": 23.22481983155012,
     "h": 5.188803165084474,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.74245434868436,
     "lon": -135.0767371562886,
     "w": 18.018317248672247,
     "d": 29.156406967900693,
     "h": 5.426066515258781,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71527986024435,
     "lon": -135.0756687471301,
     "w": 26.614932822994888,
     "d": 32.82587174512446,
     "h": 11.62795256051611,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72340481083708,
     "lon": -135.0804433616758,
     "w": 15.802761955186725,
     "d": 14.654683955945075,
     "h": 8.304480021588489,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71816608419566,
     "lon": -135.10399973599928,
     "w": 32.738707778044045,
     "d": 14.671806376427412,
     "h": 8.008251155541528,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71243091950302,
     "lon": -135.07842369608142,
     "w": 34.67986603081226,
     "d": 23.559098961763084,
     "h": 26.06370433177487,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73240318527305,
     "lon": -135.08705084003603,
     "w": 14.592859766446054,
     "d": 30.420486507937312,
     "h": 16.886063692857324,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.729570733463255,
     "lon": -135.02377513082126,
     "w": 25.43995571322739,
     "d": 35.671400857158005,
     "h": 11.64616605477762,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73638857699805,
     "lon": -135.05341571952832,
     "w": 27.750814677216113,
     "d": 17.477860897779465,
     "h": 7.4621143647984205,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.7383170271699,
     "lon": -135.07055170912005,
     "w": 33.73705906048417,
     "d": 26.709786153398454,
     "h": 5.139629494011904,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71051104096478,
     "lon": -135.0424452465502,
     "w": 15.786262567155063,
     "d": 20.42857493646443,
     "h": 9.32694393712124,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70590669730426,
     "lon": -135.02099206660222,
     "w": 17.422958990558982,
     "d": 17.091774062253535,
     "h": 5.078662541861035,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.719564808862444,
     "lon": -135.07312087921207,
     "w": 17.41601807344705,
     "d": 19.24447437003255,
     "h": 18.008013676112522,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73125480128681,
     "lon": -135.0762973787875,
     "w": 25.96480344980955,
     "d": 14.293558607809246,
     "h": 5.0000008419279425,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.717935467013845,
     "lon": -135.04238669506105,
     "w": 24.86486568953842,
     "d": 29.283209120854735,
     "h": 9.885166479646092,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72197310272924,
     "lon": -135.00810443964036,
     "w": 14.028792241588235,
     "d": 27.530466695316136,
     "h": 9.927087046733956,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.74162205094277,
     "lon": -135.05385834211015,
     "w": 25.48608131054789,
     "d": 35.4993004873395,
     "h": 5.143221906528297,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71596171384399,
     "lon": -135.0747376076657,
     "w": 30.28511629626155,
     "d": 27.522682293318212,
     "h": 12.637731772722134,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.7328488181072,
     "lon": -135.04179520360455,
     "w": 34.00335270445794,
     "d": 18.48144125379622,
     "h": 8.563811768882212,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71840449511298,
     "lon": -135.07072531384648,
     "w": 19.74323141388595,
     "d": 22.786178135313094,
     "h": 21.12898871167571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72088532185724,
     "lon": -135.03510145979877,
     "w": 17.22810281533748,
     "d": 25.152454491704702,
     "h": 28.534445347556385,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.734923373513645,
     "lon": -135.0939521080763,
     "w": 17.71170476078987,
     "d": 26.47082759719342,
     "h": 5.02687398005131,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73438245488833,
     "lon": -135.0834517876082,
     "w": 18.00075105484575,
     "d": 18.472243083640933,
     "h": 5.772061009840532,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70267660612911,
     "lon": -135.04734808849892,
     "w": 32.043278651311994,
     "d": 21.505950656719506,
     "h": 8.952042178158596,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.707175555800426,
     "lon": -135.08818612455462,
     "w": 23.65522898826748,
     "d": 18.519218251109123,
     "h": 8.732134374098187,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.719835395774005,
     "lon": -135.06718904643935,
     "w": 25.923452395945787,
     "d": 15.958079091273248,
     "h": 8.82460062748261,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.74107592209356,
     "lon": -135.05522177989562,
     "w": 31.763098071329296,
     "d": 14.142101617529988,
     "h": 8.742100027938179,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.707056280790056,
     "lon": -135.0413670576906,
     "w": 20.33978924714029,
     "d": 22.306507320143282,
     "h": 30.501769658377913,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.731238356938334,
     "lon": -135.089095922795,
     "w": 17.526898344047368,
     "d": 28.22165158763528,
     "h": 12.13248867861093,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72907139885524,
     "lon": -135.0911534204896,
     "w": 25.77931172400713,
     "d": 17.04922654759139,
     "h": 5.000095213586284,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70744313589142,
     "lon": -135.07190973707526,
     "w": 26.21188823785633,
     "d": 26.71077107451856,
     "h": 5.020523646643793,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72424819135892,
     "lon": -135.06689706367223,
     "w": 20.892754847183824,
     "d": 21.915121112950146,
     "h": 7.249977885331765,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71966090910282,
     "lon": -135.04035316247268,
     "w": 21.681116902269423,
     "d": 28.28160985559225,
     "h": 5.0648368375168715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70465814485692,
     "lon": -135.07575395772847,
     "w": 34.08710306510329,
     "d": 18.227837204001844,
     "h": 45.490362143969094,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70907056774093,
     "lon": -135.028083778454,
     "w": 33.680801707319915,
     "d": 33.84968108870089,
     "h": 38.58530180965682,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.729746340575296,
     "lon": -135.02436305861613,
     "w": 22.51174290291965,
     "d": 20.892515339888632,
     "h": 42.62914781809912,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71866070763327,
     "lon": -135.0904263275422,
     "w": 17.261264828033745,
     "d": 33.717667769640684,
     "h": 8.105255798023936,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71823538393264,
     "lon": -135.06250476739754,
     "w": 31.938719615340233,
     "d": 29.30860927980393,
     "h": 5.029662737197937,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.719875850205966,
     "lon": -135.07611016299094,
     "w": 20.863214067183435,
     "d": 18.835501162335277,
     "h": 6.8859077245630385,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.727557629904204,
     "lon": -135.03124473449554,
     "w": 32.85399237461388,
     "d": 24.50029526371509,
     "h": 5.389861087414879,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73250198455977,
     "lon": -135.06726601869377,
     "w": 22.399934322573245,
     "d": 15.958449482917786,
     "h": 17.826752115539257,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72346837855161,
     "lon": -135.09172746747072,
     "w": 28.92423877492547,
     "d": 20.15050674136728,
     "h": 5.206978047144749,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72740785150358,
     "lon": -135.09686890779827,
     "w": 16.37298735510558,
     "d": 32.55136136896908,
     "h": 5.001948084690264,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71351052665947,
     "lon": -135.07673371344538,
     "w": 22.132665684446692,
     "d": 35.275410995818675,
     "h": 44.47446480471886,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.730337122118065,
     "lon": -135.02723599987226,
     "w": 18.922298763878644,
     "d": 16.384864915162325,
     "h": 15.65251476015315,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71880534944504,
     "lon": -135.0688381413159,
     "w": 30.537439726293087,
     "d": 21.23317531775683,
     "h": 5.0714905723977015,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70711898514628,
     "lon": -135.07419037332832,
     "w": 30.98104232456535,
     "d": 31.148229306563735,
     "h": 32.386753076875564,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71907750732206,
     "lon": -135.06376545516108,
     "w": 24.047756919637322,
     "d": 22.874151636846364,
     "h": 10.866761791031948,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72840144794162,
     "lon": -135.04902073002,
     "w": 31.631513097323477,
     "d": 17.313752330839634,
     "h": 5.054153333170698,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71960196299596,
     "lon": -135.06545444546498,
     "w": 29.085227262228727,
     "d": 14.159139766357839,
     "h": 22.614199245214245,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71755204286558,
     "lon": -135.02305607775745,
     "w": 25.590211960487068,
     "d": 33.17894330061972,
     "h": 15.993043676661664,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.716454359646946,
     "lon": -135.08225110652157,
     "w": 24.75215628556907,
     "d": 21.74817066732794,
     "h": 22.398529962212187,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73973368272571,
     "lon": -135.05399892633227,
     "w": 15.738645476289093,
     "d": 20.735427167266607,
     "h": 5.616864361750075,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73688201888901,
     "lon": -135.0696443131586,
     "w": 17.4134618639946,
     "d": 21.14428238850087,
     "h": 12.272946829023283,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.698983113083216,
     "lon": -135.0475390551886,
     "w": 17.010876244865358,
     "d": 29.017401857301593,
     "h": 5.140663152035312,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70957213163571,
     "lon": -135.0263954814673,
     "w": 29.665370808914304,
     "d": 34.215042588301,
     "h": 32.43976906139963,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.742149089355934,
     "lon": -135.0504595039638,
     "w": 32.99964015278965,
     "d": 26.117637112736702,
     "h": 12.784151498475968,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.717728136296564,
     "lon": -135.05737474717458,
     "w": 35.76169602945447,
     "d": 21.5591027950868,
     "h": 8.074870632650981,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71043985390946,
     "lon": -135.0417604407001,
     "w": 26.599878172390163,
     "d": 32.37540936656296,
     "h": 5.01490294569086,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72281258124311,
     "lon": -135.02668506708503,
     "w": 26.947401290759444,
     "d": 21.48585081193596,
     "h": 9.267175023614023,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72245170375042,
     "lon": -135.09028768549044,
     "w": 20.121811618097126,
     "d": 27.588423434644938,
     "h": 33.05730616630892,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71977278239057,
     "lon": -135.05734467516405,
     "w": 31.059316851198673,
     "d": 16.583258922211826,
     "h": 7.837246257148138,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.726272691749934,
     "lon": -135.02348594537813,
     "w": 27.825221016071737,
     "d": 14.729678055271506,
     "h": 10.039894865438622,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71138487560149,
     "lon": -135.0622853475458,
     "w": 17.44527550972998,
     "d": 34.21230680216104,
     "h": 5.16622328489509,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70032997876714,
     "lon": -135.08093163814084,
     "w": 26.0023699933663,
     "d": 29.810388557612896,
     "h": 32.311345450676285,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72250209698304,
     "lon": -135.06046560876194,
     "w": 22.975594844669104,
     "d": 24.035889296792448,
     "h": 12.309071437069257,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.740313925438834,
     "lon": -135.0552038069523,
     "w": 15.819046842865646,
     "d": 24.471486190333962,
     "h": 47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73915403053032,
     "lon": -135.0478129302822,
     "w": 27.924737675115466,
     "d": 17.115900465287268,
     "h": 43.60582230247465,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72636845539371,
     "lon": -135.06679698847572,
     "w": 23.361477670259774,
     "d": 26.858869891613722,
     "h": 8.611604346704013,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70091765127324,
     "lon": -135.05522827850865,
     "w": 26.036139026284218,
     "d": 16.444216552190483,
     "h": 5.283259630993036,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.738461358530145,
     "lon": -135.06266265809987,
     "w": 24.98139627929777,
     "d": 33.59149253182113,
     "h": 32.312931556326845,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73952873395138,
     "lon": -135.06587237969626,
     "w": 35.39959412999451,
     "d": 21.2615817906335,
     "h": 45.52445074653645,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.73418090061986,
     "lon": -135.02982037710976,
     "w": 17.332337201572955,
     "d": 31.416519910097122,
     "h": 24.79032583512125,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.70829481311574,
     "lon": -135.0191015854468,
     "w": 24.118258241564035,
     "d": 24.41293219383806,
     "h": 6.195352134930781,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72191056391885,
     "lon": -135.04551365546567,
     "w": 19.697249527089298,
     "d": 33.71220703609288,
     "h": 47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.711363276682206,
     "lon": -135.04325546311776,
     "w": 27.371215304359794,
     "d": 28.538473741151392,
     "h": 22.262726827075962,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.717764253651886,
     "lon": -135.05975203610265,
     "w": 18.570810441859066,
     "d": 32.59679247811437,
     "h": 25.637012882378443,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.71997421525821,
     "lon": -135.0131121053767,
     "w": 18.63772874325514,
     "d": 22.35686261486262,
     "h": 15.001515462063436,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.702044254044694,
     "lon": -135.06675657296816,
     "w": 34.229348628781736,
     "d": 34.280617808923125,
     "h": 14.526050996408157,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.72355138755157,
     "lon": -135.05957840326639,
     "w": 15.79069391824305,
     "d": 33.91011639405042,
     "h": 7.400350139778029,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06373161966151,
     "lon": -139.43066270921298,
     "w": 31.447068938054144,
     "d": 35.70883543044329,
     "h": 6.834780831544726,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06274351342671,
     "lon": -139.42615889925233,
     "w": 28.73946801945567,
     "d": 16.65941636171192,
     "h": 11.252857142857142,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06109688493923,
     "lon": -139.4335094593769,
     "w": 24.8493009833619,
     "d": 22.733474308624864,
     "h": 11.252857142857142,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.05977776516818,
     "lon": -139.43423136253085,
     "w": 31.556159434840083,
     "d": 29.996742331422865,
     "h": 5.004769303122574,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06234688306782,
     "lon": -139.437719727461,
     "w": 20.881775570102036,
     "d": 18.276289399713278,
     "h": 5.016715912334504,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06371665898604,
     "lon": -139.430531129207,
     "w": 20.80461487174034,
     "d": 19.31931264977902,
     "h": 5.0215726108568735,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06126784688236,
     "lon": -139.4380617927864,
     "w": 30.26946411188692,
     "d": 23.447726799175143,
     "h": 5.673994867209823,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06011496089926,
     "lon": -139.4240426593308,
     "w": 27.357748763635755,
     "d": 33.55208328086883,
     "h": 5.025210626696755,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.05987956367689,
     "lon": -139.4318439432932,
     "w": 30.3892974415794,
     "d": 21.622492894530296,
     "h": 11.252857142857142,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06227507256042,
     "lon": -139.42876720464517,
     "w": 19.586515743285418,
     "d": 19.148091129027307,
     "h": 5.908125115259533,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.05791688472875,
     "lon": -139.42438339210238,
     "w": 15.438111673109233,
     "d": 29.288622053340077,
     "h": 9.635342437434538,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.060514883862,
     "lon": -139.4401815219464,
     "w": 23.68273321352899,
     "d": 18.397208006121218,
     "h": 11.252857142857142,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06029920234985,
     "lon": -139.43083921772853,
     "w": 18.890450020320714,
     "d": 14.334593627601862,
     "h": 5.430612969547117,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06387439712937,
     "lon": -139.42962985101394,
     "w": 26.288117296993732,
     "d": 29.580902899615467,
     "h": 6.643931251310611,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06158989206936,
     "lon": -139.43701028226533,
     "w": 16.7603807291016,
     "d": 30.567955305799842,
     "h": 6.44443731286753,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.06057051895291,
     "lon": -139.42859413216553,
     "w": 29.79330169595778,
     "d": 26.373891447670758,
     "h": 5.525788337512523,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.05733522210531,
     "lon": -139.43484281276068,
     "w": 28.857272529043257,
     "d": 32.91906609386206,
     "h": 11.252857142857142,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.233465375554594,
     "lon": -133.34749033188533,
     "w": 17.89326524361968,
     "d": 17.163082777522504,
     "h": 5.135445381194491,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.22889844551159,
     "lon": -133.3520885597472,
     "w": 29.80750026088208,
     "d": 25.224978456273675,
     "h": 5.000005751366238,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.232070155718546,
     "lon": -133.3473784351022,
     "w": 30.489500178024173,
     "d": 34.88001511339098,
     "h": 7.327187700286504,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.232850374836055,
     "lon": -133.35050904642392,
     "w": 33.35233458597213,
     "d": 15.961135398596525,
     "h": 5.332605246477734,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.2317317095572,
     "lon": -133.3555558604868,
     "w": 27.06440941989422,
     "d": 31.775002810172737,
     "h": 5.076044826759449,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.234175648782646,
     "lon": -133.34814320168525,
     "w": 15.576800934039056,
     "d": 15.042464522644877,
     "h": 5.99897321296891,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.23249702630824,
     "lon": -133.35202330574808,
     "w": 32.46982738561928,
     "d": 28.54949871916324,
     "h": 5.247650937359829,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.23430833760007,
     "lon": -133.35086350843764,
     "w": 30.525074095465243,
     "d": 35.100607335567474,
     "h": 5.190182727718,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.0611580986204,
     "lon": -128.7088589221916,
     "w": 26.919215116649866,
     "d": 34.65770704206079,
     "h": 5.14169186955445,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.062547201494766,
     "lon": -128.7131363243685,
     "w": 16.36500611435622,
     "d": 25.710428344085813,
     "h": 9.009661558595194,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.061795879390445,
     "lon": -128.721294350314,
     "w": 21.101986756548285,
     "d": 29.63926307950169,
     "h": 6.235859119342884,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.065388346345564,
     "lon": -128.72066097521028,
     "w": 19.127666388638318,
     "d": 31.136604715138674,
     "h": 10.494285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.06178165062928,
     "lon": -128.71936090964408,
     "w": 15.998580656945705,
     "d": 31.301827530376613,
     "h": 5.664678348491341,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.060894842924014,
     "lon": -128.70997134576245,
     "w": 31.317304133437574,
     "d": 23.550003534182906,
     "h": 5.054978195376299,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.06363316541221,
     "lon": -128.71270999028204,
     "w": 19.41629464365542,
     "d": 28.685724248178303,
     "h": 10.494285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.06492149195885,
     "lon": -128.7081007924027,
     "w": 27.61292461398989,
     "d": 22.573709942400455,
     "h": 10.494285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.060996896687904,
     "lon": -128.71867355631287,
     "w": 27.73856122419238,
     "d": 27.262281610630453,
     "h": 10.494285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.065725256776716,
     "lon": -128.70924358421465,
     "w": 16.714701804332435,
     "d": 30.709975684061646,
     "h": 10.494285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.06173122866242,
     "lon": -128.7204494632846,
     "w": 34.134244767948985,
     "d": 31.99331890884787,
     "h": 5.906489914475523,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.08991738731894,
     "lon": -136.28971288184252,
     "w": 28.376731378026307,
     "d": 26.922013845294714,
     "h": 9.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.09069239527063,
     "lon": -136.29402439031773,
     "w": 19.7586989402771,
     "d": 17.961250412277877,
     "h": 5.420809638964803,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.09030550664443,
     "lon": -136.29208657127873,
     "w": 35.06215918716043,
     "d": 25.648471815511584,
     "h": 5.212811049132545,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.0923366424957,
     "lon": -136.29335383651684,
     "w": 14.544728921726346,
     "d": 35.51756101567298,
     "h": 5.00578990875365,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.094553467157134,
     "lon": -136.29750743105194,
     "w": 19.70750163588673,
     "d": 24.063570752739906,
     "h": 5.078795935107902,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.09441779730791,
     "lon": -136.29482526015738,
     "w": 27.27925919368863,
     "d": 14.541938624344766,
     "h": 5.36721276759953,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.09297583617639,
     "lon": -136.28411653802982,
     "w": 16.040005604736507,
     "d": 18.712306084111333,
     "h": 6.774570952242053,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.091918545238066,
     "lon": -136.29780527426834,
     "w": 27.040413921698928,
     "d": 31.705129683949053,
     "h": 5.309101167338574,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.75357528611548,
     "lon": -137.50650748964716,
     "w": 19.00517683196813,
     "d": 15.997759822756052,
     "h": 9.982857142857142,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.75624165433828,
     "lon": -137.51326555198492,
     "w": 29.979873217642307,
     "d": 30.83561551105231,
     "h": 5.1139323598918605,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.75337877157402,
     "lon": -137.50407049340808,
     "w": 33.38113690819591,
     "d": 21.626481732353568,
     "h": 5.0003531193369275,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.75236186671909,
     "lon": -137.50674534331554,
     "w": 23.12677481211722,
     "d": 34.853488330729306,
     "h": 6.16904404506878,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.75071376408192,
     "lon": -137.5090675979867,
     "w": 29.83225029055029,
     "d": 28.278052620589733,
     "h": 6.01822039887657,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.75247925910146,
     "lon": -137.50936418292557,
     "w": 26.612086918205023,
     "d": 33.504437177442014,
     "h": 6.709895242277978,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.75386555930075,
     "lon": -137.50624806590363,
     "w": 32.736493992619216,
     "d": 14.706349292770028,
     "h": 6.5875227303432435,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.754114055685775,
     "lon": -137.51207753932474,
     "w": 19.71628431789577,
     "d": 33.552535065449774,
     "h": 5.029032768612028,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.59522180631268,
     "lon": -135.90123594234984,
     "w": 34.359323856420815,
     "d": 19.452686946839094,
     "h": 5.002280438937913,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.592811466145214,
     "lon": -135.90111533016278,
     "w": 30.678315952420235,
     "d": 22.422550085000694,
     "h": 5.0000000193875795,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.59492394666169,
     "lon": -135.9021926953017,
     "w": 24.591322562657297,
     "d": 26.604921041056514,
     "h": 5.863757156615912,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.595935310014,
     "lon": -135.8945651050689,
     "w": 25.520258547738194,
     "d": 31.770784330554307,
     "h": 5.109121616320654,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.595058965946045,
     "lon": -135.8925526911976,
     "w": 29.76769578550011,
     "d": 27.821746915578842,
     "h": 5.585545385967489,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.59510825942419,
     "lon": -135.89923882225452,
     "w": 19.489707056432962,
     "d": 23.357975817285478,
     "h": 9.268571428571429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.59183451676336,
     "lon": -135.89392649235498,
     "w": 29.294714148156345,
     "d": 34.40784169919789,
     "h": 5.001021757303725,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.59319305333468,
     "lon": -135.90265636113955,
     "w": 26.350858947262168,
     "d": 21.148579792119563,
     "h": 5.220818937690506,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.167261849741536,
     "lon": -132.7191667448579,
     "w": 28.171479885466397,
     "d": 15.823149282485247,
     "h": 9.354285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.17104873114271,
     "lon": -132.72639620109288,
     "w": 33.91540562361479,
     "d": 28.01777709554881,
     "h": 5.062640800415831,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.16653494345683,
     "lon": -132.72078518568685,
     "w": 18.264928369782865,
     "d": 18.888515388593078,
     "h": 9.354285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.16731291136422,
     "lon": -132.7195841841834,
     "w": 23.14575050212443,
     "d": 24.060838480480015,
     "h": 5.058756592704126,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.16797122239718,
     "lon": -132.72616447363922,
     "w": 16.621755906380713,
     "d": 27.36003602296114,
     "h": 9.354285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.16692746619751,
     "lon": -132.7193348647506,
     "w": 21.135729532688856,
     "d": 15.519005044363439,
     "h": 8.456043393830143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.16771116493831,
     "lon": -132.73000650257828,
     "w": 18.432996454648674,
     "d": 14.73588883318007,
     "h": 5.003903648104669,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.168994908661524,
     "lon": -132.7279695189451,
     "w": 17.527916191145778,
     "d": 28.01182618085295,
     "h": 5.900014157182888,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.56891167077507,
     "lon": -139.84568354306234,
     "w": 16.755251181311905,
     "d": 30.382073160260916,
     "h": 9.337142857142856,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.57147951762784,
     "lon": -139.83989140448952,
     "w": 35.711749225854874,
     "d": 24.347927707247436,
     "h": 5.777533376322299,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.56878248338508,
     "lon": -139.83357262713562,
     "w": 29.9871060019359,
     "d": 28.567390812560916,
     "h": 9.337142857142856,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.56646613494297,
     "lon": -139.84274167516477,
     "w": 26.713127689436078,
     "d": 16.924464073963463,
     "h": 9.337142857142856,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.56912512517151,
     "lon": -139.83932233491979,
     "w": 20.650053516961634,
     "d": 16.033155843615532,
     "h": 5.011160403465578,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.56836661430124,
     "lon": -139.83903570360582,
     "w": 17.28377403691411,
     "d": 34.87003981228918,
     "h": 5.026185791056905,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.56881290487968,
     "lon": -139.83563158496634,
     "w": 34.480266998521984,
     "d": 16.53952786512673,
     "h": 9.337142857142856,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.57010117327151,
     "lon": -139.84490906684618,
     "w": 22.577572321519256,
     "d": 29.886666626669466,
     "h": 6.939305288169912,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82224559316369,
     "lon": -136.57393917131367,
     "w": 30.450855334289372,
     "d": 34.67801967635751,
     "h": 5.092060913416366,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82231064523505,
     "lon": -136.58361819090757,
     "w": 24.211244769394398,
     "d": 27.453353787772357,
     "h": 5.000037352457575,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82316117429641,
     "lon": -136.5774132493914,
     "w": 29.36375908460468,
     "d": 14.368636241182685,
     "h": 9.387982302610993,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82377061563101,
     "lon": -136.575673448113,
     "w": 30.6981362644583,
     "d": 34.91721073258668,
     "h": 6.268136019584489,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.820821852553514,
     "lon": -136.57401687922984,
     "w": 22.326229059137404,
     "d": 14.120258294045925,
     "h": 5.252041087185791,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.825440189987596,
     "lon": -136.5776815164454,
     "w": 31.46653252467513,
     "d": 20.267472027800977,
     "h": 5.066540329649652,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.822340208451365,
     "lon": -136.57164848045352,
     "w": 14.008860069327056,
     "d": 17.574290106073022,
     "h": 6.144466100457864,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82437429830795,
     "lon": -136.57227502548818,
     "w": 20.177844000980258,
     "d": 32.313636102713645,
     "h": 7.262945840124322,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.97888354147601,
     "lon": -132.45098523287876,
     "w": 18.320433762855828,
     "d": 30.32424719259143,
     "h": 8.05681577706392,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.982642103635236,
     "lon": -132.44993307645657,
     "w": 18.095143780112267,
     "d": 33.820940407924354,
     "h": 5.047338792233434,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.98096439126643,
     "lon": -132.45014605605812,
     "w": 17.27935569640249,
     "d": 34.75786599330604,
     "h": 9.442857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.979576951746054,
     "lon": -132.44917997135565,
     "w": 18.068954022601247,
     "d": 21.144676906056702,
     "h": 5.090398718063593,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.977917447447254,
     "lon": -132.44270800661735,
     "w": 20.662253052927554,
     "d": 17.953473806381226,
     "h": 9.442857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.97849804090006,
     "lon": -132.45049793945057,
     "w": 24.554831717163324,
     "d": 28.299383050762117,
     "h": 6.024817332201801,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.98075651998606,
     "lon": -132.4404962393356,
     "w": 25.717330659739673,
     "d": 21.728763507679105,
     "h": 5.003325197855087,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.98269101736796,
     "lon": -132.44362777949033,
     "w": 35.20621078275144,
     "d": 23.449724660255015,
     "h": 5.009405754331402,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.30133249330507,
     "lon": -134.2718379896784,
     "w": 14.093364213593304,
     "d": 31.037773836404085,
     "h": 5.847478711760432,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.30338816121827,
     "lon": -134.26691248861962,
     "w": 25.246113799512386,
     "d": 24.766918341629207,
     "h": 5.416498406552671,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.30237653941815,
     "lon": -134.2727793157142,
     "w": 34.40474086906761,
     "d": 31.29078227840364,
     "h": 9.381428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.304369978682985,
     "lon": -134.27475483636485,
     "w": 17.26275289990008,
     "d": 19.707822372205555,
     "h": 5.0031659891601254,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.29960600162881,
     "lon": -134.27228432858428,
     "w": 32.778738596476614,
     "d": 19.08197382837534,
     "h": 5.594292153643629,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.30251384442195,
     "lon": -134.27460238829713,
     "w": 22.546695601195097,
     "d": 16.29335619416088,
     "h": 9.381428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.303620344189525,
     "lon": -134.2711744881021,
     "w": 35.563266965560615,
     "d": 22.501155162230134,
     "h": 7.626894714704194,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.29876163203875,
     "lon": -134.27278147445736,
     "w": 23.84117761068046,
     "d": 34.13868992868811,
     "h": 8.676623419750408,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.17949391091026,
     "lon": -134.7034798713792,
     "w": 35.36157326120883,
     "d": 30.928440000861883,
     "h": 9.43,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.17519325528073,
     "lon": -134.71042431015863,
     "w": 31.662300884723663,
     "d": 34.0696765659377,
     "h": 5.3306876495448625,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.177410482051876,
     "lon": -134.71418859390386,
     "w": 34.95494908746332,
     "d": 16.21473769657314,
     "h": 5.32226315791216,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.17834554053317,
     "lon": -134.70329591052294,
     "w": 35.41226147301495,
     "d": 25.398280736990273,
     "h": 5.401110345339033,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.17788211414027,
     "lon": -134.70465824858374,
     "w": 24.725253866054118,
     "d": 31.686033323407173,
     "h": 7.454919820741042,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.177689210662244,
     "lon": -134.70844900317508,
     "w": 32.606407929211855,
     "d": 18.574289224110544,
     "h": 5.010428882256594,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.17769816580467,
     "lon": -134.7102774897013,
     "w": 21.146102885715663,
     "d": 18.725853802636266,
     "h": 9.43,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.17698549641228,
     "lon": -134.70673771050602,
     "w": 30.913837319239974,
     "d": 19.231369615532458,
     "h": 8.855489869162414,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.38101938643273,
     "lon": -140.8718694869292,
     "w": 24.024848808534443,
     "d": 25.03797084465623,
     "h": 6.087270950744641,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.38227465527863,
     "lon": -140.88210659453867,
     "w": 20.621392108500004,
     "d": 14.852574761025608,
     "h": 5.028009774088185,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.38045154067355,
     "lon": -140.88323985859185,
     "w": 21.6970167895779,
     "d": 26.320297738537192,
     "h": 5.20220078504656,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.38035099174247,
     "lon": -140.87947741907644,
     "w": 21.82232745923102,
     "d": 28.643671934492886,
     "h": 9.111428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.38115084660351,
     "lon": -140.87378868740012,
     "w": 15.550634616054595,
     "d": 18.241093270480633,
     "h": 8.733666523798629,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.38100954689437,
     "lon": -140.8810025591096,
     "w": 33.353574719280005,
     "d": 33.97220685984939,
     "h": 5.004605636063225,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.37893907739363,
     "lon": -140.8739793788555,
     "w": 17.3399305222556,
     "d": 16.549992302432656,
     "h": 5.015798173146043,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.38058711269817,
     "lon": -140.8785326593769,
     "w": 25.509433133527637,
     "d": 22.155994006432593,
     "h": 5.028717230413758,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.25229423407068,
     "lon": -138.80205673139335,
     "w": 25.98615258652717,
     "d": 16.12903879210353,
     "h": 5.361763411332619,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.253516332367525,
     "lon": -138.80420261004085,
     "w": 22.094678059220314,
     "d": 33.71675581019372,
     "h": 5.000009793989267,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.257690706291456,
     "lon": -138.80257212813453,
     "w": 24.207794866524637,
     "d": 19.04280328564346,
     "h": 6.150237519226886,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.257059843790984,
     "lon": -138.80429846417053,
     "w": 15.69648021645844,
     "d": 35.702914726920426,
     "h": 5.054659354809064,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.255797680971924,
     "lon": -138.80100550879928,
     "w": 24.623296678997576,
     "d": 21.431823164224625,
     "h": 5.065570788686745,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.252835288831854,
     "lon": -138.80481022647726,
     "w": 17.402186755090952,
     "d": 20.58007327374071,
     "h": 5.184819547468958,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.255524765554746,
     "lon": -138.7946922620676,
     "w": 27.176312680356205,
     "d": 17.660010175779462,
     "h": 5.1594872721328295,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.253771112305586,
     "lon": -138.796740226344,
     "w": 30.818921169266105,
     "d": 28.738498465158045,
     "h": 9.054285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.35660598900011,
     "lon": -139.02354928292203,
     "w": 16.09693265426904,
     "d": 29.72432603314519,
     "h": 9.10142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.357209166102685,
     "lon": -139.0196994924629,
     "w": 16.4111153408885,
     "d": 22.12395829986781,
     "h": 5.0000000391387065,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.35488813593016,
     "lon": -139.02189448551908,
     "w": 30.381761162541807,
     "d": 18.813933109864593,
     "h": 5.002345148084946,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.355801847400954,
     "lon": -139.01909099585475,
     "w": 16.11349324323237,
     "d": 20.111539204604924,
     "h": 7.90592515375889,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.35541034742245,
     "lon": -139.02523614109396,
     "w": 16.201548465527594,
     "d": 18.316183514893055,
     "h": 5.474303712363047,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.357141244171494,
     "lon": -139.02068047430052,
     "w": 20.149682085961103,
     "d": 19.76160459127277,
     "h": 9.10142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.3581460049627,
     "lon": -139.02350224010718,
     "w": 17.97709536831826,
     "d": 15.758216077461839,
     "h": 5.000570308218148,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.355748595049306,
     "lon": -139.02248922162013,
     "w": 20.240532932803035,
     "d": 16.272835933603346,
     "h": 9.10142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.85059179906366,
     "lon": -135.47708985390057,
     "w": 28.352435898967087,
     "d": 27.395587023347616,
     "h": 7.0201427726440375,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.85102075444218,
     "lon": -135.4846292434431,
     "w": 22.17138907313347,
     "d": 31.029329019598663,
     "h": 8.038149341013172,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.85282947093833,
     "lon": -135.48126684161178,
     "w": 25.188832974992692,
     "d": 29.66326637379825,
     "h": 5.183409802459551,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.85286603817627,
     "lon": -135.4838233681421,
     "w": 14.253946678712964,
     "d": 25.37699928600341,
     "h": 6.392064317446924,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.85067208866182,
     "lon": -135.4754966243879,
     "w": 17.25390346441418,
     "d": 24.73948834836483,
     "h": 5.9851753353706325,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.848090864634464,
     "lon": -135.47526386524407,
     "w": 24.816008526831865,
     "d": 35.40908139105886,
     "h": 8.151001317835076,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.84978657071825,
     "lon": -135.47847458352445,
     "w": 24.737220297567546,
     "d": 23.289350302889943,
     "h": 5.01916737125043,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.848728204072266,
     "lon": -135.47870193344943,
     "w": 19.731337821111083,
     "d": 21.841289431788027,
     "h": 8.41467878249472,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.271536366273764,
     "lon": -134.84741372849925,
     "w": 19.337020535953343,
     "d": 26.302710983902216,
     "h": 9.117010176505826,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.270584561891376,
     "lon": -134.85098359159664,
     "w": 16.411975391209126,
     "d": 20.76423546206206,
     "h": 6.871879891947319,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.270500041600485,
     "lon": -134.85532522749259,
     "w": 26.682179554365575,
     "d": 22.06984513066709,
     "h": 9.614285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.26882747391499,
     "lon": -134.85106372046957,
     "w": 33.87678980268538,
     "d": 22.92398521769792,
     "h": 5.948287496780707,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.26947328592069,
     "lon": -134.85597891866672,
     "w": 34.52939274255186,
     "d": 31.998467706143856,
     "h": 8.990876310653555,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.27214071947892,
     "lon": -134.8495420745397,
     "w": 29.732686158269644,
     "d": 20.451161204837263,
     "h": 5.485389915480099,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.26940392919984,
     "lon": -134.85405329016854,
     "w": 30.757537382654846,
     "d": 18.41714728809893,
     "h": 5.000078278650135,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.26988407049262,
     "lon": -134.84750954773563,
     "w": 20.408805621787906,
     "d": 31.88478455785662,
     "h": 9.614285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.03128435772282,
     "lon": -128.87274496351225,
     "w": 14.919468608684838,
     "d": 28.982784401625395,
     "h": 5.1740155417802365,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.029981024209235,
     "lon": -128.8694511612431,
     "w": 17.019203945994377,
     "d": 22.169078323058784,
     "h": 6.440240351740735,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.03280961946255,
     "lon": -128.86818225083812,
     "w": 31.256034604273736,
     "d": 16.063736824318767,
     "h": 5.070316489964777,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.03302488281136,
     "lon": -128.86763495792994,
     "w": 26.045903535559773,
     "d": 31.289736074395478,
     "h": 6.431980422636275,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.027056930498745,
     "lon": -128.87195525033067,
     "w": 34.87787744496018,
     "d": 17.75533014535904,
     "h": 5.07809683347555,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.02765957216583,
     "lon": -128.86771621536178,
     "w": 35.881869826465845,
     "d": 14.610691017471254,
     "h": 9.202857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.02778776447743,
     "lon": -128.86836871054197,
     "w": 21.52761724125594,
     "d": 32.25089810974896,
     "h": 5.7163470119004485,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.0269949844501,
     "lon": -128.8700855398332,
     "w": 31.40236901305616,
     "d": 23.023201988078654,
     "h": 6.752772137926715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.48026458152492,
     "lon": -133.29922029798934,
     "w": 34.1982984887436,
     "d": 27.38915352895856,
     "h": 5.323711842133226,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.485339286941695,
     "lon": -133.29561373026783,
     "w": 19.39332040399313,
     "d": 30.976104001514614,
     "h": 9.018571428571429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.48086507013244,
     "lon": -133.30205046106784,
     "w": 22.153508781455457,
     "d": 18.577596789225936,
     "h": 5.328747158556091,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.48128686420542,
     "lon": -133.30169115518558,
     "w": 14.1066629383713,
     "d": 34.56935225892812,
     "h": 7.705031248073743,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.48030332826177,
     "lon": -133.30087894367907,
     "w": 32.82036129478365,
     "d": 31.201825238764286,
     "h": 6.969933383930215,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.4852933502694,
     "lon": -133.29905637449545,
     "w": 20.685411643236876,
     "d": 15.412519766949117,
     "h": 5.43974951377458,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.483923291359595,
     "lon": -133.29461315417936,
     "w": 35.85856369417161,
     "d": 24.322012985125184,
     "h": 5.000000134734466,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.481126859733,
     "lon": -133.2953926351339,
     "w": 30.9549860637635,
     "d": 22.125689976848662,
     "h": 5.3168375051046946,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.91030288918779,
     "lon": -135.31162736980008,
     "w": 32.69707737583667,
     "d": 15.180486883968115,
     "h": 7.835088189957433,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.90983769796643,
     "lon": -135.31214671274753,
     "w": 29.36254894733429,
     "d": 31.44221709948033,
     "h": 9.028571428571428,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.90948390300546,
     "lon": -135.31759161953292,
     "w": 19.22440219577402,
     "d": 35.048230750486255,
     "h": 5.671238951139095,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.90984778862332,
     "lon": -135.30582658519378,
     "w": 26.912499712780118,
     "d": 30.111108002252877,
     "h": 5.006714584706762,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.90919356146225,
     "lon": -135.30526035428613,
     "w": 21.36930309329182,
     "d": 22.473306074738503,
     "h": 9.028571428571428,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.90711766322814,
     "lon": -135.3053237181472,
     "w": 30.04392348602414,
     "d": 22.441310844384134,
     "h": 6.868603132533909,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.90669021535192,
     "lon": -135.31063956533472,
     "w": 16.265826265327632,
     "d": 30.31058377213776,
     "h": 5.961701804289398,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.908065993325955,
     "lon": -135.31274351584062,
     "w": 35.77470273338258,
     "d": 31.630976856686175,
     "h": 5.60966081524424,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.38250973606778,
     "lon": -136.68255189482812,
     "w": 18.80973379779607,
     "d": 30.25983775034547,
     "h": 5.05346496771002,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.38391307391404,
     "lon": -136.6771545593522,
     "w": 16.347154773771763,
     "d": 17.231792922131717,
     "h": 5.00000017129074,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.38128332566925,
     "lon": -136.68232830319985,
     "w": 15.933016910217702,
     "d": 23.26815732382238,
     "h": 5.000871384561669,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.38384693633234,
     "lon": -136.68082325953853,
     "w": 18.30146470107138,
     "d": 29.46176386345178,
     "h": 7.8203534323570185,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.38060633335545,
     "lon": -136.6848973950616,
     "w": 32.09892921987921,
     "d": 32.312791757285595,
     "h": 9.051428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.381945819626495,
     "lon": -136.68301873999334,
     "w": 14.625839497894049,
     "d": 34.849354594014585,
     "h": 5.714779397282625,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.38471027941838,
     "lon": -136.67985840511395,
     "w": 30.602012681774795,
     "d": 32.02194646932185,
     "h": 5.023208799676936,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.38244107962262,
     "lon": -136.6896327476906,
     "w": 24.636215372011065,
     "d": 18.117683538235724,
     "h": 6.618621026198291,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.01587508140109,
     "lon": -131.17784466393533,
     "w": 35.495870110578835,
     "d": 29.563706677407026,
     "h": 9.015714285714285,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.01911529533691,
     "lon": -131.18153332791076,
     "w": 28.773506596684456,
     "d": 31.549489977769554,
     "h": 6.100469407578432,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.017394039219,
     "lon": -131.17883772076854,
     "w": 23.61596944089979,
     "d": 31.487170515581965,
     "h": 6.101082735960951,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.01639232976516,
     "lon": -131.18309202757254,
     "w": 14.822790386155248,
     "d": 34.56187922973186,
     "h": 5.03015224973483,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.01830746817893,
     "lon": -131.18343043780803,
     "w": 16.465546132065356,
     "d": 15.98502990603447,
     "h": 6.1830672944018055,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.0172306187685,
     "lon": -131.18295833113802,
     "w": 26.406478587538004,
     "d": 24.114380813203752,
     "h": 5.013323335471088,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.01402393376038,
     "lon": -131.1834621044309,
     "w": 28.939701373688877,
     "d": 33.6132437158376,
     "h": 8.435940493171648,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.01556790631732,
     "lon": -131.18646976091435,
     "w": 24.232433220371604,
     "d": 30.12463601026684,
     "h": 5.002407625168782,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.45127786156198,
     "lon": -134.34619776252924,
     "w": 29.226074998266995,
     "d": 14.101103980094194,
     "h": 10.065714285714286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.45052991177662,
     "lon": -134.35426435625513,
     "w": 31.738139145076275,
     "d": 28.52306247781962,
     "h": 9.4368835648832,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.45301766549571,
     "lon": -134.35309227324387,
     "w": 24.99000325705856,
     "d": 14.76390222273767,
     "h": 5.345458008766389,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.448174446028425,
     "lon": -134.34675635553276,
     "w": 29.713453391566873,
     "d": 33.191124816425145,
     "h": 5.027273665930216,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.45213795923427,
     "lon": -134.35349726396183,
     "w": 32.37785286549479,
     "d": 27.440559156239033,
     "h": 5.748373111299408,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.44936201610318,
     "lon": -134.34392177192612,
     "w": 27.457106929272413,
     "d": 14.047371252439916,
     "h": 5.7569674221266,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.450576574370295,
     "lon": -134.35543156224892,
     "w": 15.704253974370658,
     "d": 14.06998729147017,
     "h": 7.860342950410699,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.44712963029585,
     "lon": -134.34647610001878,
     "w": 27.276040909811854,
     "d": 27.221177839674056,
     "h": 8.598274131872174,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    }
   ],
   "lines": [],
   "labels": [
    {
     "lat": 60.715,
     "lon": -135.04,
     "text": "SS Klondike sternwheeler",
     "sub": "Whitehorse waterfront",
     "priority": 90,
     "lift": 58
    },
    {
     "lat": 60.716,
     "lon": -135.053,
     "text": "Yukon Legislative Building",
     "sub": "2071 2nd Avenue, Whitehorse",
     "priority": 90,
     "lift": 55
    },
    {
     "lat": 64.062,
     "lon": -139.43,
     "text": "Diamond Tooth Gerties",
     "sub": "4th Avenue, Dawson City",
     "priority": 90,
     "lift": 52
    },
    {
     "lat": 63.945,
     "lon": -139.325,
     "text": "Dredge No. 4",
     "sub": "Bonanza Creek, Dawson",
     "priority": 90,
     "lift": 60
    },
    {
     "lat": 60.063,
     "lon": -128.71,
     "text": "Sign Post Forest",
     "sub": "Alaska Highway, Watson Lake",
     "priority": 90,
     "lift": 46
    },
    {
     "lat": 60.67,
     "lon": -135.03,
     "text": "Miles Canyon",
     "sub": "Yukon River, Whitehorse",
     "priority": 90,
     "lift": 70
    },
    {
     "lat": 60.7212,
     "lon": -135.0568,
     "text": "Whitehorse",
     "sub": "28,201 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 107
    },
    {
     "lat": 64.0601,
     "lon": -139.432,
     "text": "Dawson City",
     "sub": "1,577 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 71.25285714285714
    },
    {
     "lat": 62.2319,
     "lon": -133.3536,
     "text": "Faro",
     "sub": "440 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.62857142857143
    },
    {
     "lat": 60.0631,
     "lon": -128.7147,
     "text": "Watson Lake",
     "sub": "1,046 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.49428571428571
    },
    {
     "lat": 62.0933,
     "lon": -136.2917,
     "text": "Carmacks",
     "sub": "588 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.84
    },
    {
     "lat": 60.7533,
     "lon": -137.51,
     "text": "Haines Junction",
     "sub": "688 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.98285714285714
    },
    {
     "lat": 63.5931,
     "lon": -135.8961,
     "text": "Mayo",
     "sub": "188 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.26857142857143
    },
    {
     "lat": 60.1683,
     "lon": -132.725,
     "text": "Teslin",
     "sub": "248 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.35428571428571
    },
    {
     "lat": 67.5686,
     "lon": -139.8378,
     "text": "Old Crow",
     "sub": "236 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.33714285714285
    },
    {
     "lat": 62.8231,
     "lon": -136.5789,
     "text": "Pelly Crossing",
     "sub": "353 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.50428571428571
    },
    {
     "lat": 61.98,
     "lon": -132.4467,
     "text": "Ross River",
     "sub": "310 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.44285714285715
    },
    {
     "lat": 60.3017,
     "lon": -134.2717,
     "text": "Tagish",
     "sub": "267 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.38142857142857
    },
    {
     "lat": 60.1772,
     "lon": -134.7078,
     "text": "Carcross",
     "sub": "301 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.43
    },
    {
     "lat": 62.3806,
     "lon": -140.8778,
     "text": "Beaver Creek",
     "sub": "78 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.11142857142858
    },
    {
     "lat": 61.255,
     "lon": -138.8,
     "text": "Destruction Bay",
     "sub": "38 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.05428571428571
    },
    {
     "lat": 61.3569,
     "lon": -139.0236,
     "text": "Burwash Landing",
     "sub": "71 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.10142857142857
    },
    {
     "lat": 60.85,
     "lon": -135.48,
     "text": "Ibex Valley",
     "sub": "390 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.55714285714285
    },
    {
     "lat": 60.27,
     "lon": -134.85,
     "text": "Mount Lorne",
     "sub": "430 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.61428571428571
    },
    {
     "lat": 60.03,
     "lon": -128.87,
     "text": "Upper Liard",
     "sub": "142 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.20285714285714
    },
    {
     "lat": 60.4833,
     "lon": -133.3,
     "text": "Johnsons Crossing",
     "sub": "13 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.01857142857143
    },
    {
     "lat": 63.9083,
     "lon": -135.3111,
     "text": "Keno City",
     "sub": "20 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.02857142857142
    },
    {
     "lat": 63.3833,
     "lon": -136.6833,
     "text": "Stewart Crossing",
     "sub": "36 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.05142857142857
    },
    {
     "lat": 60.0167,
     "lon": -131.1833,
     "text": "Swift River",
     "sub": "11 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.01571428571428
    },
    {
     "lat": 60.45,
     "lon": -134.35,
     "text": "Marsh Lake",
     "sub": "746 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.06571428571428
    }
   ],
   "movers": []
  },
  {
   "id": "nature",
   "color": "#2f7d4f",
   "markers": [
    {
     "lat": 60.62,
     "lon": -138.33,
     "w": 90000,
     "d": 90000,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 69.52,
     "lon": -139.52,
     "w": 77992.96073987857,
     "d": 77992.96073987857,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 68.37,
     "lon": -139.85,
     "w": 52065.253794814045,
     "d": 52065.253794814045,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 67.9,
     "lon": -137.8,
     "w": 63680.98578054121,
     "d": 63680.98578054121,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 60.35,
     "lon": -136.3,
     "w": 43849.98170658852,
     "d": 43849.98170658852,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 61.3,
     "lon": -139.0,
     "w": 43147.189163721494,
     "d": 43147.189163721494,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 64.5,
     "lon": -138.3,
     "w": 37047.97199880859,
     "d": 37047.97199880859,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 69.58,
     "lon": -139.05,
     "w": 8507.110891645098,
     "d": 8507.110891645098,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 60.85,
     "lon": -135.3,
     "w": 9000,
     "d": 9000,
     "h": 5,
     "lift": 2,
     "color": "#7fae4c",
     "wrap": "farm-rows"
    },
    {
     "lat": 60.7,
     "lon": -139.8,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#c9d4dc",
     "wrap": "forest-canopy"
    },
    {
     "lat": 61.2,
     "lon": -135.5,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#3d6b52",
     "wrap": "forest-canopy"
    },
    {
     "lat": 62.5,
     "lon": -135.0,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#4a7d4f",
     "wrap": "forest-canopy"
    },
    {
     "lat": 68.0,
     "lon": -139.0,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#8a8f5f",
     "wrap": "forest-canopy"
    },
    {
     "lat": 60.63958,
     "lon": -135.12032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6397,
     "lon": -135.12032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63982,
     "lon": -135.12032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63994,
     "lon": -135.12032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64006,
     "lon": -135.12032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64018,
     "lon": -135.12032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6403,
     "lon": -135.12032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64042,
     "lon": -135.12032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63958,
     "lon": -135.12016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6397,
     "lon": -135.12016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63982,
     "lon": -135.12016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63994,
     "lon": -135.12016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64006,
     "lon": -135.12016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64018,
     "lon": -135.12016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6403,
     "lon": -135.12016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64042,
     "lon": -135.12016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63958,
     "lon": -135.12,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6397,
     "lon": -135.12,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63982,
     "lon": -135.12,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63994,
     "lon": -135.12,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64006,
     "lon": -135.12,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64018,
     "lon": -135.12,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6403,
     "lon": -135.12,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64042,
     "lon": -135.12,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63958,
     "lon": -135.11984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6397,
     "lon": -135.11984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63982,
     "lon": -135.11984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63994,
     "lon": -135.11984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64006,
     "lon": -135.11984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64018,
     "lon": -135.11984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6403,
     "lon": -135.11984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64042,
     "lon": -135.11984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63958,
     "lon": -135.11968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6397,
     "lon": -135.11968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63982,
     "lon": -135.11968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.63994,
     "lon": -135.11968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64006,
     "lon": -135.11968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64018,
     "lon": -135.11968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.6403,
     "lon": -135.11968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.64042,
     "lon": -135.11968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449580000000005,
     "lon": -134.35031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.4497,
     "lon": -134.35031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.44982,
     "lon": -134.35031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449940000000005,
     "lon": -134.35031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45006,
     "lon": -134.35031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45018,
     "lon": -134.35031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.450300000000006,
     "lon": -134.35031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45042,
     "lon": -134.35031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449580000000005,
     "lon": -134.35016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.4497,
     "lon": -134.35016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.44982,
     "lon": -134.35016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449940000000005,
     "lon": -134.35016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45006,
     "lon": -134.35016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45018,
     "lon": -134.35016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.450300000000006,
     "lon": -134.35016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45042,
     "lon": -134.35016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449580000000005,
     "lon": -134.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.4497,
     "lon": -134.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.44982,
     "lon": -134.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449940000000005,
     "lon": -134.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45006,
     "lon": -134.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45018,
     "lon": -134.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.450300000000006,
     "lon": -134.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45042,
     "lon": -134.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449580000000005,
     "lon": -134.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.4497,
     "lon": -134.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.44982,
     "lon": -134.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449940000000005,
     "lon": -134.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45006,
     "lon": -134.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45018,
     "lon": -134.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.450300000000006,
     "lon": -134.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45042,
     "lon": -134.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449580000000005,
     "lon": -134.34968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.4497,
     "lon": -134.34968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.44982,
     "lon": -134.34968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.449940000000005,
     "lon": -134.34968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45006,
     "lon": -134.34968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45018,
     "lon": -134.34968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.450300000000006,
     "lon": -134.34968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.45042,
     "lon": -134.34968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.34958,
     "lon": -135.05032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.3497,
     "lon": -135.05032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.34982,
     "lon": -135.05032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.349940000000004,
     "lon": -135.05032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35006,
     "lon": -135.05032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35018,
     "lon": -135.05032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.350300000000004,
     "lon": -135.05032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35042,
     "lon": -135.05032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.34958,
     "lon": -135.05016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.3497,
     "lon": -135.05016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.34982,
     "lon": -135.05016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.349940000000004,
     "lon": -135.05016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35006,
     "lon": -135.05016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35018,
     "lon": -135.05016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.350300000000004,
     "lon": -135.05016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35042,
     "lon": -135.05016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.34958,
     "lon": -135.05,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.3497,
     "lon": -135.05,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.34982,
     "lon": -135.05,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.349940000000004,
     "lon": -135.05,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35006,
     "lon": -135.05,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35018,
     "lon": -135.05,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.350300000000004,
     "lon": -135.05,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35042,
     "lon": -135.05,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.34958,
     "lon": -135.04984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.3497,
     "lon": -135.04984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.34982,
     "lon": -135.04984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.349940000000004,
     "lon": -135.04984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35006,
     "lon": -135.04984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.35018,
     "lon": -135.04984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24958,
     "lon": -135.45031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2497,
     "lon": -135.45031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24982,
     "lon": -135.45031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24994,
     "lon": -135.45031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25006,
     "lon": -135.45031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25018,
     "lon": -135.45031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2503,
     "lon": -135.45031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25042,
     "lon": -135.45031999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24958,
     "lon": -135.45015999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2497,
     "lon": -135.45015999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24982,
     "lon": -135.45015999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24994,
     "lon": -135.45015999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25006,
     "lon": -135.45015999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25018,
     "lon": -135.45015999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2503,
     "lon": -135.45015999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25042,
     "lon": -135.45015999999998,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24958,
     "lon": -135.45,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2497,
     "lon": -135.45,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24982,
     "lon": -135.45,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24994,
     "lon": -135.45,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25006,
     "lon": -135.45,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25018,
     "lon": -135.45,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2503,
     "lon": -135.45,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25042,
     "lon": -135.45,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24958,
     "lon": -135.44984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2497,
     "lon": -135.44984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24982,
     "lon": -135.44984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24994,
     "lon": -135.44984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25006,
     "lon": -135.44984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25018,
     "lon": -135.44984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2503,
     "lon": -135.44984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25042,
     "lon": -135.44984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24958,
     "lon": -135.44968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2497,
     "lon": -135.44968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24982,
     "lon": -135.44968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.24994,
     "lon": -135.44968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25006,
     "lon": -135.44968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25018,
     "lon": -135.44968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.2503,
     "lon": -135.44968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.25042,
     "lon": -135.44968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09958,
     "lon": -138.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.0997,
     "lon": -138.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09982,
     "lon": -138.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.099940000000004,
     "lon": -138.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10006,
     "lon": -138.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10018,
     "lon": -138.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.100300000000004,
     "lon": -138.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10042,
     "lon": -138.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09958,
     "lon": -138.55016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.0997,
     "lon": -138.55016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09982,
     "lon": -138.55016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.099940000000004,
     "lon": -138.55016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10006,
     "lon": -138.55016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10018,
     "lon": -138.55016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.100300000000004,
     "lon": -138.55016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10042,
     "lon": -138.55016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09958,
     "lon": -138.55,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.0997,
     "lon": -138.55,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09982,
     "lon": -138.55,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.099940000000004,
     "lon": -138.55,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10006,
     "lon": -138.55,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10018,
     "lon": -138.55,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.100300000000004,
     "lon": -138.55,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10042,
     "lon": -138.55,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09958,
     "lon": -138.54984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.0997,
     "lon": -138.54984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09982,
     "lon": -138.54984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.099940000000004,
     "lon": -138.54984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10006,
     "lon": -138.54984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10018,
     "lon": -138.54984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.100300000000004,
     "lon": -138.54984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10042,
     "lon": -138.54984000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09958,
     "lon": -138.54968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.0997,
     "lon": -138.54968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.09982,
     "lon": -138.54968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.099940000000004,
     "lon": -138.54968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10006,
     "lon": -138.54968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10018,
     "lon": -138.54968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.100300000000004,
     "lon": -138.54968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.10042,
     "lon": -138.54968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49958,
     "lon": -138.22032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.4997,
     "lon": -138.22032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49982,
     "lon": -138.22032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49994,
     "lon": -138.22032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50006,
     "lon": -138.22032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50018,
     "lon": -138.22032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.5003,
     "lon": -138.22032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50042,
     "lon": -138.22032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49958,
     "lon": -138.22016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.4997,
     "lon": -138.22016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49982,
     "lon": -138.22016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49994,
     "lon": -138.22016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50006,
     "lon": -138.22016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50018,
     "lon": -138.22016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.5003,
     "lon": -138.22016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50042,
     "lon": -138.22016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49958,
     "lon": -138.22,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.4997,
     "lon": -138.22,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49982,
     "lon": -138.22,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49994,
     "lon": -138.22,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50006,
     "lon": -138.22,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50018,
     "lon": -138.22,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.5003,
     "lon": -138.22,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50042,
     "lon": -138.22,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49958,
     "lon": -138.21984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.4997,
     "lon": -138.21984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49982,
     "lon": -138.21984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49994,
     "lon": -138.21984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50006,
     "lon": -138.21984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50018,
     "lon": -138.21984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.5003,
     "lon": -138.21984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50042,
     "lon": -138.21984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49958,
     "lon": -138.21968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.4997,
     "lon": -138.21968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49982,
     "lon": -138.21968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.49994,
     "lon": -138.21968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50006,
     "lon": -138.21968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50018,
     "lon": -138.21968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.5003,
     "lon": -138.21968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 64.50042,
     "lon": -138.21968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    }
   ],
   "lines": [],
   "labels": [
    {
     "lat": 60.62,
     "lon": -138.33,
     "text": "Kluane National Park and Reserve",
     "sub": "2,198,000 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 69.52,
     "lon": -139.52,
     "text": "Ivvavik National Park",
     "sub": "975,000 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 68.37,
     "lon": -139.85,
     "text": "Vuntut National Park",
     "sub": "434,500 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 67.9,
     "lon": -137.8,
     "text": "Ni'iinlii Njik Territorial Park",
     "sub": "650,000 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 60.35,
     "lon": -136.3,
     "text": "Kusawa Territorial Park",
     "sub": "308,200 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 61.3,
     "lon": -139.0,
     "text": "Asi Keyi Territorial Park",
     "sub": "298,400 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 64.5,
     "lon": -138.3,
     "text": "Tombstone Territorial Park",
     "sub": "220,000 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 69.58,
     "lon": -139.05,
     "text": "Herschel Island-Qikiqtaruk Territorial Park",
     "sub": "11,600 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 60.85,
     "lon": -135.3,
     "text": "Whitehorse-area farms (modelled patchwork, small Yukon agriculture)",
     "sub": "hay, vegetables, livestock",
     "priority": 70,
     "lift": 200
    },
    {
     "lat": 60.7,
     "lon": -139.8,
     "text": "Alpine / Icefield",
     "sub": "rock, snow, Kluane icefields",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 61.2,
     "lon": -135.5,
     "text": "Subalpine",
     "sub": "spruce, fir, alpine meadow",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 62.5,
     "lon": -135.0,
     "text": "Boreal Forest",
     "sub": "white/black spruce, lodgepole pine, aspen, birch",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 68.0,
     "lon": -139.0,
     "text": "Arctic Tundra",
     "sub": "treeless tundra, Old Crow Flats wetlands",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 60.64,
     "lon": -135.12,
     "text": "Wolf Creek Campground",
     "sub": "20–40 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 60.45,
     "lon": -134.35,
     "text": "Marsh Lake Campground",
     "sub": "30–50 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 60.35,
     "lon": -135.05,
     "text": "Twin Lakes Campground",
     "sub": "15–30 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 61.25,
     "lon": -135.45,
     "text": "Fox Lake Campground",
     "sub": "20–40 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 61.1,
     "lon": -138.55,
     "text": "Congdon Creek Campground",
     "sub": "30–50 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 64.5,
     "lon": -138.22,
     "text": "Tombstone Campground",
     "sub": "20–40 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    }
   ],
   "movers": []
  },
  {
   "id": "airports",
   "color": "#7dd3fc",
   "markers": [
    {
     "lat": 60.709,
     "lon": -135.067,
     "w": 46,
     "d": 2896,
     "h": 1.2,
     "heading": 2.4958208303518914,
     "color": "#3a4048",
     "wrap": "runway"
    },
    {
     "lat": 60.709,
     "lon": -135.067,
     "w": 220,
     "d": 80,
     "h": 22,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 64.043,
     "lon": -139.128,
     "w": 30,
     "d": 1533,
     "h": 1.2,
     "heading": 2.2689280275926285,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 64.043,
     "lon": -139.128,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 60.115,
     "lon": -128.822,
     "w": 46,
     "d": 1676,
     "h": 1.2,
     "heading": 1.4486232791552935,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 60.115,
     "lon": -128.822,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 67.57,
     "lon": -139.839,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 0.5235987755982988,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 67.57,
     "lon": -139.839,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 60.785,
     "lon": -137.44,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.2689280275926285,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 60.785,
     "lon": -137.44,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 63.616,
     "lon": -135.866,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.9670597283903604,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 63.616,
     "lon": -135.866,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 62.207,
     "lon": -133.375,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 0.8726646259971648,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 62.207,
     "lon": -133.375,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 60.172,
     "lon": -132.742,
     "w": 23,
     "d": 1067,
     "h": 1.2,
     "heading": 1.5707963267948966,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 60.172,
     "lon": -132.742,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 62.415,
     "lon": -140.866,
     "w": 23,
     "d": 1067,
     "h": 1.2,
     "heading": 1.9198621771937625,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 62.415,
     "lon": -140.866,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 61.371,
     "lon": -139.042,
     "w": 23,
     "d": 1067,
     "h": 1.2,
     "heading": 2.6179938779914944,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 61.371,
     "lon": -139.042,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 62.106,
     "lon": -136.197,
     "w": 23,
     "d": 1067,
     "h": 1.2,
     "heading": 1.9198621771937625,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 62.106,
     "lon": -136.197,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 61.973,
     "lon": -132.433,
     "w": 23,
     "d": 1067,
     "h": 1.2,
     "heading": 1.5707963267948966,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 61.973,
     "lon": -132.433,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    }
   ],
   "lines": [
    {
     "points": [
      [
       60.719388287985524,
       -135.0830004273987
      ],
      [
       60.69861171201448,
       -135.0509995726013
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       64.0474259495403,
       -139.1400509106962
      ],
      [
       64.03857405045972,
       -139.11594908930377
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       60.114082586150076,
       -128.8369956341477
      ],
      [
       60.11591741384993,
       -128.8070043658523
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       67.5652583319834,
       -139.84617486994324
      ],
      [
       67.57474166801659,
       -139.83182513005676
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       60.788519394970386,
       -137.44859322522598
      ],
      [
       60.78148060502961,
       -137.43140677477402
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       63.621392025920414,
       -135.86813949521724
      ],
      [
       63.610607974079585,
       -135.8638605047828
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       62.20348060502961,
       -133.38399516279623
      ],
      [
       62.21051939497039,
       -133.36600483720377
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       60.172,
       -132.7516351219539
      ],
      [
       60.172,
       -132.73236487804607
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       62.41663912815724,
       -140.87572536730542
      ],
      [
       62.413360871842755,
       -140.8562746326946
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       61.375150418190074,
       -139.04700117741197
      ],
      [
       61.36684958180993,
       -139.03699882258803
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       62.107639128157246,
       -136.20662614128116
      ],
      [
       62.10436087184276,
       -136.18737385871884
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       61.973,
       -132.44319922683988
      ],
      [
       61.973,
       -132.4228007731601
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       62.376000000000005,
       -137.0975
      ],
      [
       64.043,
       -139.128
      ]
     ],
     "color": "#7dd3fc",
     "lift": 6100,
     "opacity": 0.35,
     "wrap": "air-route"
    },
    {
     "points": [
      [
       64.043,
       -139.128
      ],
      [
       65.8065,
       -139.4835
      ],
      [
       67.57,
       -139.839
      ]
     ],
     "color": "#7dd3fc",
     "lift": 6100,
     "opacity": 0.35,
     "wrap": "air-route"
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       60.412000000000006,
       -131.9445
      ],
      [
       60.115,
       -128.822
      ]
     ],
     "color": "#7dd3fc",
     "lift": 6100,
     "opacity": 0.35,
     "wrap": "air-route"
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       54.9525,
       -129.124
      ],
      [
       49.196,
       -123.181
      ]
     ],
     "color": "#7dd3fc",
     "lift": 10600,
     "opacity": 0.35,
     "wrap": "air-route"
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       61.586,
       -124.7535
      ],
      [
       62.463,
       -114.44
      ]
     ],
     "color": "#7dd3fc",
     "lift": 10600,
     "opacity": 0.35,
     "wrap": "air-route"
    },
    {
     "points": [
      [
       64.043,
       -139.128
      ],
      [
       66.1735,
       -136.305
      ],
      [
       68.304,
       -133.482
      ]
     ],
     "color": "#7dd3fc",
     "lift": 6100,
     "opacity": 0.35,
     "wrap": "air-route"
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       60.747,
       -136.2535
      ],
      [
       60.785,
       -137.44
      ]
     ],
     "color": "#7dd3fc",
     "lift": 3000,
     "opacity": 0.35,
     "wrap": "air-route"
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       62.1625,
       -135.4665
      ],
      [
       63.616,
       -135.866
      ]
     ],
     "color": "#7dd3fc",
     "lift": 3000,
     "opacity": 0.35,
     "wrap": "air-route"
    }
   ],
   "labels": [
    {
     "lat": 60.709,
     "lon": -135.067,
     "text": "YXY · Whitehorse Erik Nielsen Intl",
     "sub": "runway 2,896 m",
     "priority": 94,
     "lift": 140
    },
    {
     "lat": 64.043,
     "lon": -139.128,
     "text": "YDA · Dawson City",
     "sub": "runway 1,533 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 60.115,
     "lon": -128.822,
     "text": "YQH · Watson Lake",
     "sub": "runway 1,676 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 67.57,
     "lon": -139.839,
     "text": "YOC · Old Crow",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 60.785,
     "lon": -137.44,
     "text": "YHT · Haines Junction",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 63.616,
     "lon": -135.866,
     "text": "YMA · Mayo",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 62.207,
     "lon": -133.375,
     "text": "ZFA · Faro",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 60.172,
     "lon": -132.742,
     "text": "YWJ · Teslin",
     "sub": "runway 1,067 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 62.415,
     "lon": -140.866,
     "text": "YXQ · Beaver Creek",
     "sub": "runway 1,067 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 61.371,
     "lon": -139.042,
     "text": "YDB · Burwash",
     "sub": "runway 1,067 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 62.106,
     "lon": -136.197,
     "text": "YCM · Carmacks",
     "sub": "runway 1,067 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 61.973,
     "lon": -132.433,
     "text": "YRR · Ross River",
     "sub": "runway 1,067 m",
     "priority": 70,
     "lift": 140
    }
   ],
   "movers": [
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       62.376000000000005,
       -137.0975
      ],
      [
       64.043,
       -139.128
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YXY → YDA · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       64.043,
       -139.128
      ],
      [
       65.8065,
       -139.4835
      ],
      [
       67.57,
       -139.839
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YDA → YOC · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       60.412000000000006,
       -131.9445
      ],
      [
       60.115,
       -128.822
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YXY → YQH · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       54.9525,
       -129.124
      ],
      [
       49.196,
       -123.181
      ]
     ],
     "speedKmh": 780,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 10600,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YXY → YVR · 737-500",
     "sub": "780 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       61.586,
       -124.7535
      ],
      [
       62.463,
       -114.44
      ]
     ],
     "speedKmh": 780,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 10600,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YXY → YZF · 737-500",
     "sub": "780 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       64.043,
       -139.128
      ],
      [
       66.1735,
       -136.305
      ],
      [
       68.304,
       -133.482
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YDA → YEV · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       60.747,
       -136.2535
      ],
      [
       60.785,
       -137.44
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YXY → YHT · Cessna Caravan",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       60.709,
       -135.067
      ],
      [
       62.1625,
       -135.4665
      ],
      [
       63.616,
       -135.866
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YXY → YMA · Cessna Caravan",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    }
   ]
  },
  {
   "id": "life",
   "color": "#e8b88a",
   "markers": [
    {
     "lat": 60.7212,
     "lon": -135.0568,
     "w": 260,
     "d": 260,
     "h": 28,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 64.0601,
     "lon": -139.432,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.2319,
     "lon": -133.3536,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.0631,
     "lon": -128.7147,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.0933,
     "lon": -136.2917,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.7533,
     "lon": -137.51,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 63.5931,
     "lon": -135.8961,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.1683,
     "lon": -132.725,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 67.5686,
     "lon": -139.8378,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.8231,
     "lon": -136.5789,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 61.98,
     "lon": -132.4467,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.3017,
     "lon": -134.2717,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.1772,
     "lon": -134.7078,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.3806,
     "lon": -140.8778,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 61.255,
     "lon": -138.8,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 61.3569,
     "lon": -139.0236,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.85,
     "lon": -135.48,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.27,
     "lon": -134.85,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.03,
     "lon": -128.87,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.4833,
     "lon": -133.3,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 63.9083,
     "lon": -135.3111,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 63.3833,
     "lon": -136.6833,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.0167,
     "lon": -131.1833,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.45,
     "lon": -134.35,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 68.5,
     "lon": -139.5,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 62.0,
     "lon": -135.5,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 61.0,
     "lon": -138.5,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 61.5,
     "lon": -139.0,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 61.3,
     "lon": -136.5,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 64.06,
     "lon": -139.43,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 60.72,
     "lon": -135.06,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    }
   ],
   "lines": [],
   "labels": [
    {
     "lat": 68.5,
     "lon": -139.5,
     "text": "Porcupine caribou herd",
     "sub": "calving grounds, coastal plain · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 62.0,
     "lon": -135.5,
     "text": "Moose",
     "sub": "boreal wetlands · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 61.0,
     "lon": -138.5,
     "text": "Grizzly bear",
     "sub": "Kluane ranges · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 61.5,
     "lon": -139.0,
     "text": "Dall sheep",
     "sub": "Saint Elias slopes · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 61.3,
     "lon": -136.5,
     "text": "Wood bison (reintroduced)",
     "sub": "Aishihik area · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 64.06,
     "lon": -139.43,
     "text": "Chinook salmon",
     "sub": "Yukon River run · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 60.72,
     "lon": -135.06,
     "text": "Common raven",
     "sub": "territorial bird, Whitehorse · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 60.72,
     "lon": -135.06,
     "text": "Whitehorse",
     "sub": "Jan -15.2°C · Jul 14.8°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    },
    {
     "lat": 64.06,
     "lon": -139.43,
     "text": "Dawson City",
     "sub": "Jan -25.7°C · Jul 15.7°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    },
    {
     "lat": 67.57,
     "lon": -139.84,
     "text": "Old Crow",
     "sub": "Jan -31.0°C · Jul 14.5°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    }
   ],
   "movers": [
    {
     "points": [
      [
       64.06,
       -139.432
      ],
      [
       64.062,
       -139.5
      ]
     ],
     "speedKmh": 8,
     "w": 28,
     "d": 130,
     "h": 18,
     "lift": 10,
     "color": "#ffffff",
     "wrap": "vessel-hull",
     "label": "George Black Ferry (modelled sailing)",
     "sub": "4 kn · modelled, not live",
     "maxAlt": 1200000
    },
    {
     "points": [
      [
       60.06,
       -128.71
      ],
      [
       60.72,
       -135.06
      ],
      [
       61.36,
       -139.02
      ]
     ],
     "speedKmh": 90,
     "w": 2,
     "d": 5,
     "h": 1.8,
     "lift": 2,
     "color": "#f5c542",
     "wrap": "people-cloth",
     "label": "Alaska Highway traffic (modelled, 90 km/h)",
     "sub": "modelled traffic, not live",
     "maxAlt": 400000
    },
    {
     "points": [
      [
       64.02,
       -138.6
      ],
      [
       65.3,
       -138.2
      ],
      [
       66.6,
       -136.8
      ]
     ],
     "speedKmh": 80,
     "w": 2,
     "d": 5,
     "h": 1.8,
     "lift": 2,
     "color": "#f5c542",
     "wrap": "people-cloth",
     "label": "Dempster Highway traffic (modelled gravel, 80 km/h)",
     "sub": "modelled traffic, not live",
     "maxAlt": 400000
    }
   ]
  }
 ]
}));
