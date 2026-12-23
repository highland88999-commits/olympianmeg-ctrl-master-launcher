// lib/yukon/true-size.js — Yukon Layer 7 utilities/power/dams/sewer/underground
// (Merlin, Dec 23 2026: true-size layer-by-layer, same as BC;
// REM verbatim + official patches, 1 unit = 1 metre,
// scale-to-fit zoom, wraps every layer, REM connected final.
// Honest modelled vs surveyed in infoLines; evidence in
// ~/workspace/territories-true-size/.)
import { makeTerritory } from '../provinces/territory-engine.js';

export const YUKON_TRUE_SIZE = makeTerritory({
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
  "Layer 7 power + dams + water/sewer underground: hydro Whitehorse Rapids 40 MW, Aishihik 37 MW, Mayo 15 MW, Fish Lake 1.3 MW, Haeckel Hill wind 0.8 MW; diesel islands Watson Lake/Old Crow/Beaver Creek/Burwash (not on grid); modelled transmission corridors (not surveyed right-of-way); water treatment + trucked-water honesty; underground mines/permafrost below surface. Capacity published, never live output."
 ],
 "layerTitle": "1 unit = 1 metre · Yukon Layer 7 utilities/power/dams/sewer/underground",
 "layerHeading": "Layer 7 utilities/power/dams/sewer/underground — true-size, scale-to-fit zoom, REM register.",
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
  }
 ]
});
