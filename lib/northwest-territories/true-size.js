// lib/northwest-territories/true-size.js — Northwest Territories Layer 7 utilities/power/dams/sewer/underground
// (Merlin, Dec 23 2026: true-size layer-by-layer, same as BC;
// REM verbatim + official patches, 1 unit = 1 metre,
// scale-to-fit zoom, wraps every layer, REM connected final.
// Honest modelled vs surveyed in infoLines; evidence in
// ~/workspace/territories-true-size/.)
import { makeTerritory } from '../provinces/territory-engine.js';

export const NORTHWEST_TERRITORIES_TRUE_SIZE = makeTerritory({
 "name": "Northwest Territories",
 "slug": "northwest-territories",
 "accent": "#38bdf8",
 "bounds": {
  "latMin": 59.8,
  "latMax": 72.0,
  "lonMin": -137.0,
  "lonMax": -102.0
 },
 "spawnPlace": "Yellowknife",
 "fitAltM": 1900000,
 "baseElev": {
  "latSouth": 60,
  "elevSouth": 320,
  "latNorth": 70,
  "elevNorth": 60
 },
 "registerMeta": {
  "province": "Northwest Territories",
  "remCount": 24,
  "patchCount": 9,
  "total": 33,
  "officialTotal": 33,
  "sources": [
   "REM northwest-territories.html verbatim 24",
   "GNWT 33 official communities (9 designated-authority patches)",
   "GNWT Infrastructure highways/ferries; NTPC power"
  ],
  "typeDisagreements": [
   "Tsiigehtchic: REM Charter Community; now Hamlet",
   "Délı̨nę: REM Charter Community; now Délı̨nę Got’ı̨nę self-government",
   "Sambaa K’e patch = Trout Lake designated authority"
  ]
 },
 "register": [
  {
   "name": "Yellowknife",
   "type": "City",
   "lat": 62.454,
   "lon": -114.3718,
   "pop": 20188,
   "elevM": 205,
   "source": "rem",
   "corporate": "City of Yellowknife",
   "remOriginal": true,
   "labelPriority": 90,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Fort Smith",
   "type": "Town",
   "lat": 60.005,
   "lon": -111.88,
   "pop": 1937,
   "elevM": 205,
   "source": "rem",
   "corporate": "Town of Fort Smith",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Hay River",
   "type": "Town",
   "lat": 60.824,
   "lon": -115.799,
   "pop": 3498,
   "elevM": 165,
   "source": "rem",
   "corporate": "Town of Hay River",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Inuvik",
   "type": "Town",
   "lat": 68.361,
   "lon": -133.723,
   "pop": 3137,
   "elevM": 15,
   "source": "rem",
   "corporate": "Town of Inuvik",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Norman Wells",
   "type": "Town",
   "lat": 65.282,
   "lon": -126.831,
   "pop": 673,
   "elevM": 75,
   "source": "rem",
   "corporate": "Town of Norman Wells",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Fort Simpson",
   "type": "Village",
   "lat": 61.862,
   "lon": -121.355,
   "pop": 1100,
   "elevM": 130,
   "source": "rem",
   "corporate": "Village of Fort Simpson",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Délı̨nę",
   "type": "Charter Community",
   "lat": 65.189,
   "lon": -123.423,
   "pop": 573,
   "elevM": 210,
   "source": "rem",
   "corporate": "Délı̨nę Got’ı̨nę Government",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Fort Good Hope",
   "type": "Charter Community",
   "lat": 66.255,
   "lon": -128.633,
   "pop": 507,
   "elevM": 85,
   "source": "rem",
   "corporate": "Charter Community of Fort Good Hope",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Tsiigehtchic",
   "type": "Charter Community",
   "lat": 67.441,
   "lon": -133.759,
   "pop": 177,
   "elevM": 30,
   "source": "rem",
   "corporate": "Hamlet of Tsiigehtchic",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Behchokǫ̀",
   "type": "Community Government",
   "lat": 62.827,
   "lon": -116.058,
   "pop": 1746,
   "elevM": 180,
   "source": "rem",
   "corporate": "Community Government of Behchokǫ̀",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Gamèti",
   "type": "Community Government",
   "lat": 64.115,
   "lon": -117.35,
   "pop": 276,
   "elevM": 215,
   "source": "rem",
   "corporate": "Community Government of Gamèti",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Wekweètì",
   "type": "Community Government",
   "lat": 64.19,
   "lon": -114.18,
   "pop": 109,
   "elevM": 350,
   "source": "rem",
   "corporate": "Community Government of Wekweètì",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Whatì",
   "type": "Community Government",
   "lat": 63.14,
   "lon": -117.27,
   "pop": 543,
   "elevM": 270,
   "source": "rem",
   "corporate": "Community Government of Whatì",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Aklavik",
   "type": "Hamlet",
   "lat": 68.219,
   "lon": -135.008,
   "pop": 536,
   "elevM": 10,
   "source": "rem",
   "corporate": "Hamlet of Aklavik",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Enterprise",
   "type": "Hamlet",
   "lat": 60.555,
   "lon": -116.147,
   "pop": 75,
   "elevM": 210,
   "source": "rem",
   "corporate": "Hamlet of Enterprise",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Fort Liard",
   "type": "Hamlet",
   "lat": 60.239,
   "lon": -123.475,
   "pop": 468,
   "elevM": 215,
   "source": "rem",
   "corporate": "Hamlet of Fort Liard",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Fort McPherson",
   "type": "Hamlet",
   "lat": 67.436,
   "lon": -134.88,
   "pop": 647,
   "elevM": 30,
   "source": "rem",
   "corporate": "Hamlet of Fort McPherson",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Fort Providence",
   "type": "Hamlet",
   "lat": 61.353,
   "lon": -117.654,
   "pop": 594,
   "elevM": 160,
   "source": "rem",
   "corporate": "Hamlet of Fort Providence",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Fort Resolution",
   "type": "Hamlet",
   "lat": 61.171,
   "lon": -113.672,
   "pop": 412,
   "elevM": 165,
   "source": "rem",
   "corporate": "Hamlet of Fort Resolution",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Paulatuk",
   "type": "Hamlet",
   "lat": 69.35,
   "lon": -123.998,
   "pop": 289,
   "elevM": 10,
   "source": "rem",
   "corporate": "Hamlet of Paulatuk",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Sachs Harbour",
   "type": "Hamlet",
   "lat": 71.985,
   "lon": -125.242,
   "pop": 104,
   "elevM": 85,
   "source": "rem",
   "corporate": "Hamlet of Sachs Harbour",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Tuktoyaktuk",
   "type": "Hamlet",
   "lat": 69.445,
   "lon": -133.037,
   "pop": 937,
   "elevM": 5,
   "source": "rem",
   "corporate": "Hamlet of Tuktoyaktuk",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Tulita",
   "type": "Hamlet",
   "lat": 64.905,
   "lon": -125.572,
   "pop": 396,
   "elevM": 90,
   "source": "rem",
   "corporate": "Hamlet of Tulita",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Ulukhaktok",
   "type": "Hamlet",
   "lat": 70.736,
   "lon": -117.771,
   "pop": 408,
   "elevM": 30,
   "source": "rem",
   "corporate": "Hamlet of Ulukhaktok",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Colville Lake",
   "type": "Designated Authority",
   "lat": 67.04,
   "lon": -126.091,
   "pop": 110,
   "elevM": 240,
   "source": "official-patch",
   "corporate": "Behdzi Ahda First Nation",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Dettah",
   "type": "Designated Authority",
   "lat": 62.411,
   "lon": -114.308,
   "pop": 192,
   "elevM": 160,
   "source": "official-patch",
   "corporate": "Yellowknives Dene First Nation",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Jean Marie River",
   "type": "Designated Authority",
   "lat": 61.52,
   "lon": -120.63,
   "pop": 72,
   "elevM": 150,
   "source": "official-patch",
   "corporate": "Jean Marie River First Nation",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Kakisa",
   "type": "Designated Authority",
   "lat": 60.93,
   "lon": -117.44,
   "pop": 36,
   "elevM": 170,
   "source": "official-patch",
   "corporate": "Ka'a'gee Tu First Nation",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "K'atl'odeeche",
   "type": "Designated Authority",
   "lat": 60.83,
   "lon": -115.75,
   "pop": 250,
   "elevM": 165,
   "source": "official-patch",
   "corporate": "K'atl'odeeche First Nation (Hay River Reserve)",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Łutselk'e",
   "type": "Designated Authority",
   "lat": 62.4,
   "lon": -110.73,
   "pop": 303,
   "elevM": 160,
   "source": "official-patch",
   "corporate": "Łutsel K'e Dene First Nation",
   "remOriginal": false,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Nahanni Butte",
   "type": "Designated Authority",
   "lat": 61.04,
   "lon": -123.37,
   "pop": 81,
   "elevM": 180,
   "source": "official-patch",
   "corporate": "Nahanni Butte Dene Band",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Sambaa K'e",
   "type": "Designated Authority",
   "lat": 60.44,
   "lon": -121.22,
   "pop": 88,
   "elevM": 260,
   "source": "official-patch",
   "corporate": "Sambaa K'e First Nation (Trout Lake)",
   "remOriginal": false,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Wrigley",
   "type": "Designated Authority",
   "lat": 63.22,
   "lon": -123.47,
   "pop": 115,
   "elevM": 110,
   "source": "official-patch",
   "corporate": "Pehdzeh Ki First Nation",
   "remOriginal": false,
   "labelPriority": 60,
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
    -136.0
   ],
   [
    68.9,
    -136.5
   ],
   [
    69.35,
    -137.0
   ],
   [
    69.7,
    -135.0
   ],
   [
    69.6,
    -133.0
   ],
   [
    69.9,
    -130.0
   ],
   [
    70.2,
    -127.0
   ],
   [
    69.8,
    -124.0
   ],
   [
    69.5,
    -121.0
   ],
   [
    69.0,
    -118.0
   ],
   [
    68.5,
    -115.0
   ],
   [
    68.0,
    -110.0
   ],
   [
    67.0,
    -105.0
   ],
   [
    64.0,
    -102.0
   ],
   [
    60.0,
    -102.0
   ],
   [
    60.0,
    -136.0
   ]
  ],
  [
   [
    71.0,
    -127.5
   ],
   [
    72.2,
    -126.0
   ],
   [
    72.6,
    -123.5
   ],
   [
    71.8,
    -121.5
   ],
   [
    70.8,
    -122.5
   ],
   [
    70.6,
    -125.5
   ],
   [
    71.0,
    -127.5
   ]
  ],
  [
   [
    69.8,
    -118.5
   ],
   [
    70.9,
    -117.8
   ],
   [
    71.2,
    -115.5
   ],
   [
    70.2,
    -114.0
   ],
   [
    69.3,
    -116.0
   ],
   [
    69.8,
    -118.5
   ]
  ]
 ],
 "seaPolygons": [
  [
   [
    68.8,
    -138.0
   ],
   [
    73.5,
    -138.0
   ],
   [
    73.5,
    -108.0
   ],
   [
    68.0,
    -108.0
   ],
   [
    68.5,
    -115.0
   ],
   [
    69.0,
    -118.0
   ],
   [
    69.5,
    -121.0
   ],
   [
    69.8,
    -124.0
   ],
   [
    70.2,
    -127.0
   ],
   [
    69.9,
    -130.0
   ],
   [
    69.6,
    -133.0
   ],
   [
    69.7,
    -135.0
   ],
   [
    68.9,
    -136.5
   ],
   [
    68.8,
    -138.0
   ]
  ]
 ],
 "peaks": [
  {
   "name": "Mount Nirvana",
   "lat": 61.867,
   "lon": -127.683,
   "elevM": 2773
  },
  {
   "name": "Keele Peak (border)",
   "lat": 63.433,
   "lon": -130.317,
   "elevM": 2972
  },
  {
   "name": "Cap Mountain",
   "lat": 63.4,
   "lon": -123.2,
   "elevM": 1577
  },
  {
   "name": "Nahanni Butte",
   "lat": 61.05,
   "lon": -123.4,
   "elevM": 1400
  }
 ],
 "ridges": [
  {
   "points": [
    [
     60.5,
     -125.0
    ],
    [
     61.5,
     -127.0
    ],
    [
     62.5,
     -128.5
    ],
    [
     63.4,
     -130.3
    ]
   ],
   "heightM": 2100,
   "widthDeg": 1.0
  },
  {
   "points": [
    [
     64.5,
     -129.0
    ],
    [
     65.5,
     -128.0
    ],
    [
     66.5,
     -129.0
    ],
    [
     67.5,
     -133.0
    ]
   ],
   "heightM": 1400,
   "widthDeg": 0.9
  },
  {
   "points": [
    [
     65.0,
     -124.0
    ],
    [
     66.0,
     -126.0
    ],
    [
     67.0,
     -127.0
    ]
   ],
   "heightM": 900,
   "widthDeg": 1.0
  }
 ],
 "zones": [
  {
   "id": "alpine",
   "name": "Alpine / Mackenzie Mountains",
   "trees": "rock, alpine tundra",
   "lat": 62.0,
   "lon": -128.0,
   "tint": "#9aa5ad"
  },
  {
   "id": "subalpine",
   "name": "Subalpine",
   "trees": "spruce, fir",
   "lat": 61.0,
   "lon": -124.0,
   "tint": "#3d6b52"
  },
  {
   "id": "boreal",
   "name": "Boreal Forest",
   "trees": "spruce, pine, birch, muskeg",
   "lat": 62.0,
   "lon": -116.0,
   "tint": "#4a7d4f"
  },
  {
   "id": "tundra",
   "name": "Arctic Tundra / Barrenlands",
   "trees": "treeless tundra, eskers, shield lakes",
   "lat": 66.5,
   "lon": -112.0,
   "tint": "#8a8f5f"
  }
 ],
 "zoneBands": [
  {
   "maxLat": 64.8,
   "id": "boreal"
  },
  {
   "maxLat": 90,
   "id": "tundra"
  }
 ],
 "infoLines": [
  "Register: 33 official communities plotted — 24 from Merlin REM (northwest-territories.html) verbatim (gold, all 24 municipalities) + 9 official patches (cyan) designated-authority communities REM was missing: Colville Lake, Dettah, Jean Marie River, Kakisa, K’atl’odeeche, Łutselk’e, Nahanni Butte, Sambaa K’e, Wrigley. GNWT total 33. Populations 2021 census.",
  "Layer 1 terrain: 1 unit = 1 metre, scale-to-fit zoom whole NWT to one street. Mackenzie Mountains west (Nirvana 2,773 m, Keele 2,972 m border), Canadian Shield barrenlands east, boreal south, tundra north, Banks/Victoria islands. Interpolated relief, simplified coast/border polygons, not a DEM/survey.",
  "Layer 2 water/ice: Beaufort Sea/Amundsen Gulf, Great Slave Lake 156 m and Great Bear Lake 186 m (two of Canada largest lakes), 9 rivers (Mackenzie 1,738 km main stem, Slave, Liard, Nahanni, Peel), Virginia Falls 96 m, Alexandra/Louise Falls. Simplified shorelines, representative river widths, centreline symbol at territory zoom; lakes/sea freeze seasonally — ice roads are real winter layer, open-water geometry modelled.",
  "Layer 3 placement validation: every register point checked against simplified land polygons (mainland + Banks/Victoria) and anchor distances. Signposts name + type, footprint discs population-tier symbols. Island/coastal points validated on their island polygon.",
  "Layer 4 roads + streetlights: GNWT highways 1-10 researched centrelines (Mackenzie 1, Hay River 2, Yellowknife 3, Ingraham Trail 4, Fort Smith 5, Fort Resolution 6, Liard Trail 7, Dempster 8, Tłı̨chǫ 9, Inuvik-Tuktoyaktuk 10 opened 2017 first road to Arctic Ocean), named streets Yellowknife/Inuvik/Hay River/Fort Smith. Simplified polylines not NRN extraction; Mackenzie Valley Highway beyond Wrigley is NOT built (winter road only) — not drawn as all-weather. Streetlights modelled in communities, highways unlit.",
  "Layer 5 rail: exactly one railway — CN freight line from Alberta to Hay River (no passenger service, no rail to Yellowknife/Inuvik). Two freight stations, modelled freight at 40 km/h. Honest near-none elsewhere.",
  "Layer 6 crossings: Deh Cho Bridge 1,045 m over Mackenzie (2012, replaced ferry/ice crossing), Frank Channel bridge, Peel + Mackenzie (Tsiigehtchic) seasonal ferries with winter ice crossings, Hay River/Inuvik ports, Tuktoyaktuk harbour, Great Slave barge resupply. No tunnels claimed. Ferries/barges modelled seasonal, not live.",
  "Layer 7 power + dams + water/sewer underground: two hydro grids only — Snare 30 MW + Bluefish 6.6 MW (North Slave), Taltson 18 MW (South Slave); most other communities diesel islands, Norman Wells/Inuvik gas, Inuvik wind 3.5 MW, Colville solar-diesel hybrid; modelled corridors; utilidors/trucked water honesty; underground Giant/Con mines, Norman Wells oilfield, diamond mines, permafrost; Norman Wells pipeline modelled corridor. Capacity published, never live."
 ],
 "layerTitle": "1 unit = 1 metre · Northwest Territories Layer 7 utilities/power/dams/sewer/underground",
 "layerHeading": "Layer 7 utilities/power/dams/sewer/underground — true-size, scale-to-fit zoom, REM register.",
 "portals": [
  {
   "label": "Yukon True Size",
   "short": "YUKON",
   "route": "/yukon",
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
    "lat": 70.5,
    "lon": -134.0,
    "priority": 92
   },
   {
    "name": "Amundsen Gulf",
    "lat": 70.3,
    "lon": -122.0,
    "priority": 86
   },
   {
    "name": "Arctic Ocean",
    "lat": 72.5,
    "lon": -125.0,
    "priority": 88
   }
  ],
  "lakes": [
   {
    "name": "Great Slave Lake",
    "lat": 61.67,
    "lon": -114.0,
    "rLat": 0.85,
    "rLon": 2.6,
    "rot": 0,
    "elevM": 156,
    "priority": 96
   },
   {
    "name": "Great Bear Lake",
    "lat": 66.0,
    "lon": -121.0,
    "rLat": 0.95,
    "rLon": 1.9,
    "rot": 0,
    "elevM": 186,
    "priority": 94
   },
   {
    "name": "Great Bear Lake (Délı̨nę arm)",
    "lat": 65.2,
    "lon": -123.4,
    "rLat": 0.35,
    "rLon": 0.6,
    "rot": 0,
    "elevM": 186,
    "priority": 80
   },
   {
    "name": "Lac la Martre",
    "lat": 63.3,
    "lon": -117.5,
    "rLat": 0.35,
    "rLon": 0.55,
    "rot": 0,
    "elevM": 265,
    "priority": 76
   },
   {
    "name": "Trout Lake",
    "lat": 60.44,
    "lon": -121.22,
    "rLat": 0.25,
    "rLon": 0.4,
    "rot": 0,
    "elevM": 260,
    "priority": 70
   },
   {
    "name": "Colville Lake",
    "lat": 67.1,
    "lon": -126.1,
    "rLat": 0.18,
    "rLon": 0.3,
    "rot": 0,
    "elevM": 240,
    "priority": 70
   },
   {
    "name": "Kakisa Lake",
    "lat": 60.93,
    "lon": -117.44,
    "rLat": 0.12,
    "rLon": 0.35,
    "rot": 0,
    "elevM": 170,
    "priority": 68
   },
   {
    "name": "Marian Lake",
    "lat": 62.9,
    "lon": -116.3,
    "rLat": 0.25,
    "rLon": 0.45,
    "rot": 0,
    "elevM": 180,
    "priority": 68
   }
  ],
  "rivers": [
   {
    "name": "Mackenzie River (Deh Cho)",
    "lengthKm": 1738,
    "widthM": 1600,
    "priority": 97,
    "points": [
     [
      61.35,
      -117.65
     ],
     [
      61.86,
      -121.36
     ],
     [
      63.22,
      -123.47
     ],
     [
      64.91,
      -125.57
     ],
     [
      65.28,
      -126.83
     ],
     [
      66.26,
      -128.63
     ],
     [
      67.44,
      -133.76
     ],
     [
      68.36,
      -133.72
     ],
     [
      69.45,
      -133.04
     ]
    ]
   },
   {
    "name": "Slave River",
    "lengthKm": 415,
    "widthM": 900,
    "priority": 88,
    "points": [
     [
      60.01,
      -111.88
     ],
     [
      60.8,
      -113.5
     ],
     [
      61.17,
      -113.67
     ]
    ]
   },
   {
    "name": "Liard River",
    "lengthKm": 1115,
    "widthM": 700,
    "priority": 86,
    "points": [
     [
      60.24,
      -123.48
     ],
     [
      61.04,
      -123.37
     ],
     [
      61.86,
      -121.36
     ]
    ]
   },
   {
    "name": "Nahanni River",
    "lengthKm": 563,
    "widthM": 350,
    "priority": 84,
    "points": [
     [
      62.2,
      -128.0
     ],
     [
      61.6,
      -125.5
     ],
     [
      61.04,
      -123.37
     ]
    ]
   },
   {
    "name": "Peel River",
    "lengthKm": 684,
    "widthM": 500,
    "priority": 84,
    "points": [
     [
      67.0,
      -136.2
     ],
     [
      67.44,
      -134.88
     ],
     [
      68.22,
      -135.01
     ]
    ]
   },
   {
    "name": "Great Bear River",
    "lengthKm": 113,
    "widthM": 300,
    "priority": 78,
    "points": [
     [
      65.19,
      -123.42
     ],
     [
      64.91,
      -125.57
     ]
    ]
   },
   {
    "name": "Yellowknife River",
    "lengthKm": 250,
    "widthM": 250,
    "priority": 76,
    "points": [
     [
      63.5,
      -113.5
     ],
     [
      62.8,
      -114.2
     ],
     [
      62.45,
      -114.37
     ]
    ]
   },
   {
    "name": "Hay River",
    "lengthKm": 702,
    "widthM": 300,
    "priority": 78,
    "points": [
     [
      60.55,
      -116.15
     ],
     [
      60.82,
      -115.8
     ]
    ]
   },
   {
    "name": "Hornaday River",
    "lengthKm": 190,
    "widthM": 200,
    "priority": 70,
    "points": [
     [
      68.8,
      -123.5
     ],
     [
      69.35,
      -124.0
     ]
    ]
   }
  ],
  "waterfalls": [
   {
    "name": "Virginia Falls (Nailicho)",
    "lat": 61.6,
    "lon": -125.73,
    "heightM": 96,
    "priority": 88
   },
   {
    "name": "Alexandra Falls",
    "lat": 60.5,
    "lon": -116.28,
    "heightM": 32,
    "priority": 80
   },
   {
    "name": "Louise Falls",
    "lat": 60.52,
    "lon": -116.25,
    "heightM": 15,
    "priority": 72
   }
  ],
  "summary": {
   "lakes": 8,
   "reservoirs": 0,
   "rivers": 9,
   "waterfalls": 3
  }
 },
 "placementSummary": {
  "total": 33,
  "inside": 33,
  "corrected": 0,
  "method": "simplified land-polygon + anchor-distance validation (modelled, not official polygon extraction)"
 },
 "roads": {
  "highways": [
   {
    "route": "1",
    "name": "Mackenzie Highway",
    "cls": "arterial",
    "widthM": 11,
    "km": 690,
    "paths": [
     [
      [
       60.0,
       -117.0
      ],
      [
       60.55,
       -116.15
      ],
      [
       60.93,
       -117.44
      ],
      [
       61.35,
       -117.65
      ],
      [
       61.52,
       -120.63
      ],
      [
       61.86,
       -121.36
      ],
      [
       62.5,
       -122.5
      ],
      [
       63.22,
       -123.47
      ]
     ]
    ]
   },
   {
    "route": "2",
    "name": "Hay River Highway",
    "cls": "collector",
    "widthM": 10,
    "km": 38,
    "paths": [
     [
      [
       60.55,
       -116.15
      ],
      [
       60.82,
       -115.8
      ]
     ]
    ]
   },
   {
    "route": "3",
    "name": "Yellowknife Highway",
    "cls": "arterial",
    "widthM": 11,
    "km": 339,
    "paths": [
     [
      [
       61.35,
       -117.65
      ],
      [
       62.0,
       -116.5
      ],
      [
       62.83,
       -116.06
      ],
      [
       62.45,
       -114.37
      ]
     ]
    ]
   },
   {
    "route": "4",
    "name": "Ingraham Trail",
    "cls": "collector",
    "widthM": 9,
    "km": 70,
    "paths": [
     [
      [
       62.45,
       -114.37
      ],
      [
       62.55,
       -113.8
      ],
      [
       62.6,
       -113.2
      ]
     ]
    ]
   },
   {
    "route": "5",
    "name": "Fort Smith Highway",
    "cls": "collector",
    "widthM": 10,
    "km": 272,
    "paths": [
     [
      [
       60.82,
       -115.8
      ],
      [
       60.4,
       -114.0
      ],
      [
       60.01,
       -111.88
      ]
     ]
    ]
   },
   {
    "route": "6",
    "name": "Fort Resolution Highway",
    "cls": "local",
    "widthM": 9,
    "km": 90,
    "paths": [
     [
      [
       60.82,
       -115.8
      ],
      [
       61.17,
       -113.67
      ]
     ]
    ]
   },
   {
    "route": "7",
    "name": "Liard Trail",
    "cls": "collector",
    "widthM": 9,
    "km": 254,
    "paths": [
     [
      [
       60.0,
       -124.0
      ],
      [
       60.24,
       -123.48
      ],
      [
       61.04,
       -123.37
      ],
      [
       61.5,
       -122.0
      ],
      [
       61.86,
       -121.36
      ]
     ]
    ]
   },
   {
    "route": "8",
    "name": "Dempster Highway (NWT)",
    "cls": "collector",
    "widthM": 9,
    "km": 272,
    "paths": [
     [
      [
       67.0,
       -136.2
      ],
      [
       67.44,
       -134.88
      ],
      [
       67.44,
       -133.76
      ],
      [
       68.36,
       -133.72
      ]
     ]
    ]
   },
   {
    "route": "9",
    "name": "Tłı̨chǫ Highway",
    "cls": "collector",
    "widthM": 9,
    "km": 97,
    "paths": [
     [
      [
       62.9,
       -115.8
      ],
      [
       63.14,
       -117.27
      ]
     ]
    ]
   },
   {
    "route": "10",
    "name": "Inuvik-Tuktoyaktuk Highway",
    "cls": "collector",
    "widthM": 9,
    "km": 138,
    "paths": [
     [
      [
       68.36,
       -133.72
      ],
      [
       68.9,
       -133.4
      ],
      [
       69.45,
       -133.04
      ]
     ]
    ]
   }
  ],
  "streets": [
   {
    "name": "Franklin Avenue",
    "city": "Yellowknife",
    "cls": "collector",
    "widthM": 12,
    "range": [
     4800,
     5300
    ],
    "paths": [
     [
      [
       62.45,
       -114.38
      ],
      [
       62.458,
       -114.365
      ]
     ]
    ]
   },
   {
    "name": "50th Street",
    "city": "Yellowknife",
    "cls": "local",
    "widthM": 10,
    "paths": [
     [
      [
       62.452,
       -114.375
      ],
      [
       62.456,
       -114.36
      ]
     ]
    ]
   },
   {
    "name": "Mackenzie Road",
    "city": "Inuvik",
    "cls": "local",
    "widthM": 10,
    "paths": [
     [
      [
       68.355,
       -133.73
      ],
      [
       68.365,
       -133.715
      ]
     ]
    ]
   },
   {
    "name": "Veterans Way",
    "city": "Hay River",
    "cls": "local",
    "widthM": 10,
    "paths": [
     [
      [
       60.82,
       -115.805
      ],
      [
       60.828,
       -115.792
      ]
     ]
    ]
   },
   {
    "name": "Breynat Street",
    "city": "Fort Smith",
    "cls": "local",
    "widthM": 9,
    "paths": [
     [
      [
       60.002,
       -111.886
      ],
      [
       60.008,
       -111.874
      ]
     ]
    ]
   }
  ],
  "summary": {
   "routes": 10,
   "highwayKm": 2260,
   "streets": 5,
   "heldStreetsMatched": 5
  }
 },
 "rail": {
  "lines": [
   {
    "operator": "Canadian National",
    "label": "CN Mackenzie Northern (freight only)",
    "cls": "Main",
    "paths": [
     [
      [
       60.0,
       -116.2
      ],
      [
       60.55,
       -116.15
      ],
      [
       60.82,
       -115.8
      ]
     ]
    ]
   }
  ],
  "stations": [
   {
    "name": "Hay River",
    "lat": 60.824,
    "lon": -115.799,
    "type": "Freight Station",
    "users": [
     "CN freight"
    ]
   },
   {
    "name": "Enterprise",
    "lat": 60.555,
    "lon": -116.147,
    "type": "Freight Station",
    "users": [
     "CN freight"
    ]
   }
  ],
  "services": [
   {
    "name": "CN freight to Hay River (modelled)",
    "speedKmh": 40,
    "cars": 20,
    "color": "#c0392b",
    "kind": "freight",
    "path": [
     [
      60.0,
      -116.2
     ],
     [
      60.55,
      -116.15
     ],
     [
      60.82,
      -115.8
     ]
    ]
   }
  ],
  "summary": {
   "trackSegmentsFetched": 1,
   "trackKm": 95,
   "mainKm": 95,
   "subdivisions": [
    "Mackenzie Northern"
   ],
   "stations": 2,
   "passengerStations": 0,
   "mixedStations": 0,
   "freightStations": 2
  }
 },
 "extraLayers": [
  {
   "id": "crossings",
   "color": "#39c2d7",
   "markers": [
    {
     "lat": 61.353,
     "lon": -117.654,
     "w": 14,
     "d": 1045,
     "h": 10,
     "color": "#d8dee6",
     "wrap": "bridge-steel"
    },
    {
     "lat": 62.78,
     "lon": -115.9,
     "w": 14,
     "d": 180,
     "h": 10,
     "color": "#d8dee6",
     "wrap": "bridge-steel"
    },
    {
     "lat": 60.824,
     "lon": -115.799,
     "w": 180,
     "d": 90,
     "h": 16,
     "color": "#1d7fb8",
     "wrap": "ferry-terminal"
    },
    {
     "lat": 68.361,
     "lon": -133.723,
     "w": 180,
     "d": 90,
     "h": 16,
     "color": "#1d7fb8",
     "wrap": "ferry-terminal"
    },
    {
     "lat": 69.445,
     "lon": -133.037,
     "w": 140,
     "d": 90,
     "h": 14,
     "color": "#8a6d3b",
     "wrap": "sealift-beach"
    },
    {
     "lat": 62.454,
     "lon": -114.372,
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
       67.436,
       -134.88
      ],
      [
       67.45,
       -134.82
      ]
     ],
     "color": "#39c2d7",
     "lift": 4,
     "opacity": 0.55,
     "wrap": "ferry-route"
    },
    {
     "points": [
      [
       67.441,
       -133.759
      ],
      [
       67.46,
       -133.7
      ]
     ],
     "color": "#39c2d7",
     "lift": 4,
     "opacity": 0.55,
     "wrap": "ferry-route"
    },
    {
     "points": [
      [
       60.82,
       -115.8
      ],
      [
       62.45,
       -114.37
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
     "lat": 61.353,
     "lon": -117.654,
     "text": "Deh Cho Bridge (Mackenzie River, 1,045 m, opened 2012)",
     "sub": "bridge",
     "priority": 86,
     "lift": 70
    },
    {
     "lat": 62.78,
     "lon": -115.9,
     "text": "Dehk’e Frank Channel Bridge",
     "sub": "bridge",
     "priority": 86,
     "lift": 70
    },
    {
     "lat": 64.91,
     "lon": -125.57,
     "text": "Mackenzie River bridge (future MVH, not built — not shown as existing)",
     "sub": "not built",
     "priority": 60,
     "lift": 70
    },
    {
     "lat": 60.824,
     "lon": -115.799,
     "text": "Hay River port / MTS terminal",
     "sub": "port",
     "priority": 80,
     "lift": 60
    },
    {
     "lat": 68.361,
     "lon": -133.723,
     "text": "Inuvik marine terminal",
     "sub": "port",
     "priority": 80,
     "lift": 60
    },
    {
     "lat": 69.445,
     "lon": -133.037,
     "text": "Tuktoyaktuk harbour",
     "sub": "Arctic harbour",
     "priority": 84,
     "lift": 70
    },
    {
     "lat": 62.454,
     "lon": -114.372,
     "text": "Yellowknife dock",
     "sub": "lake dock",
     "priority": 84,
     "lift": 70
    }
   ],
   "movers": [
    {
     "points": [
      [
       67.436,
       -134.88
      ],
      [
       67.45,
       -134.82
      ]
     ],
     "speedKmh": 11.991889264938976,
     "w": 28,
     "d": 110,
     "h": 18,
     "lift": 10,
     "color": "#eaf6ff",
     "wrap": "ferry-hull",
     "label": "Peel River Ferry (seasonal, ice crossing winter)",
     "sub": "GNWT · modelled, not live",
     "maxAlt": 900000
    },
    {
     "points": [
      [
       67.441,
       -133.759
      ],
      [
       67.46,
       -133.7
      ]
     ],
     "speedKmh": 9.862095805106753,
     "w": 28,
     "d": 110,
     "h": 18,
     "lift": 10,
     "color": "#eaf6ff",
     "wrap": "ferry-hull",
     "label": "Mackenzie River Ferry at Tsiigehtchic (seasonal)",
     "sub": "GNWT · modelled, not live",
     "maxAlt": 900000
    },
    {
     "points": [
      [
       60.82,
       -115.8
      ],
      [
       62.45,
       -114.37
      ]
     ],
     "speedKmh": 8.182744763772524,
     "w": 28,
     "d": 110,
     "h": 18,
     "lift": 10,
     "color": "#eaf6ff",
     "wrap": "ferry-hull",
     "label": "Great Slave Lake barge resupply (modelled)",
     "sub": "Marine Transportation Services · modelled, not live",
     "maxAlt": 900000
    }
   ]
  },
  {
   "id": "utilities",
   "color": "#f5c542",
   "markers": [
    {
     "lat": 63.55,
     "lon": -115.8,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "generating-dam"
    },
    {
     "lat": 62.68,
     "lon": -114.27,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "generating-dam"
    },
    {
     "lat": 60.4,
     "lon": -111.55,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "generating-dam"
    },
    {
     "lat": 62.47,
     "lon": -114.42,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 68.36,
     "lon": -133.72,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 68.3,
     "lon": -133.6,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 65.28,
     "lon": -126.83,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 61.86,
     "lon": -121.36,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 68.22,
     "lon": -135.01,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 67.04,
     "lon": -126.09,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 62.45,
     "lon": -114.37,
     "w": 110,
     "d": 80,
     "h": 18,
     "color": "#e86a92",
     "wrap": "substation"
    },
    {
     "lat": 60.82,
     "lon": -115.8,
     "w": 110,
     "d": 80,
     "h": 18,
     "color": "#e86a92",
     "wrap": "substation"
    },
    {
     "lat": 62.47,
     "lon": -114.4,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 68.36,
     "lon": -133.72,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 69.45,
     "lon": -133.04,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 60.82,
     "lon": -115.8,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 62.5,
     "lon": -114.35,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 62.43,
     "lon": -114.37,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 65.28,
     "lon": -126.83,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 64.7,
     "lon": -110.6,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 69.0,
     "lon": -133.0,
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
       63.55,
       -115.8
      ],
      [
       62.83,
       -116.06
      ],
      [
       62.45,
       -114.37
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
       60.4,
       -111.55
      ],
      [
       60.01,
       -111.88
      ],
      [
       60.82,
       -115.8
      ],
      [
       61.17,
       -113.67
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
       65.28,
       -126.83
      ],
      [
       63.22,
       -123.47
      ],
      [
       61.86,
       -121.36
      ],
      [
       60.0,
       -118.5
      ]
     ],
     "color": "#39c2d7",
     "lift": -45,
     "opacity": 0.7,
     "wrap": "pipe-line"
    },
    {
     "points": [
      [
       62.47,
       -114.4
      ],
      [
       62.45,
       -114.37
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
     "lat": 63.55,
     "lon": -115.8,
     "text": "Snare Hydro System",
     "sub": "30 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 62.68,
     "lon": -114.27,
     "text": "Bluefish Hydro",
     "sub": "6.6 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 60.4,
     "lon": -111.55,
     "text": "Taltson Hydro",
     "sub": "18 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 62.47,
     "lon": -114.42,
     "text": "Jackfish Diesel (Yellowknife backup)",
     "sub": "27.7 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 68.36,
     "lon": -133.72,
     "text": "Inuvik Gas + Diesel",
     "sub": "13.8 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 68.3,
     "lon": -133.6,
     "text": "Inuvik Wind",
     "sub": "3.5 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 65.28,
     "lon": -126.83,
     "text": "Norman Wells Gas",
     "sub": "4.5 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 61.86,
     "lon": -121.36,
     "text": "Fort Simpson Diesel",
     "sub": "3.2 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 68.22,
     "lon": -135.01,
     "text": "Aklavik Diesel + Solar",
     "sub": "1.3 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 67.04,
     "lon": -126.09,
     "text": "Colville Lake Solar-Diesel Hybrid",
     "sub": "0.25 MW · NTPC",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 62.45,
     "lon": -114.37,
     "text": "Yellowknife Substation",
     "sub": "115 kV",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 60.82,
     "lon": -115.8,
     "text": "Hay River Substation",
     "sub": "115 kV",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 62.47,
     "lon": -114.4,
     "text": "Yellowknife water treatment (Yellowknife River)",
     "sub": "treated water",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 68.36,
     "lon": -133.72,
     "text": "Inuvik utilidor water/sewer",
     "sub": "above-ground utilidor, permafrost",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 69.45,
     "lon": -133.04,
     "text": "Tuktoyaktuk trucked water/sewage",
     "sub": "trucked delivery",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 60.82,
     "lon": -115.8,
     "text": "Hay River water treatment",
     "sub": "treated water",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 62.5,
     "lon": -114.35,
     "text": "Giant Mine (closed, remediation, arsenic chambers)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 62.43,
     "lon": -114.37,
     "text": "Con Mine (closed)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 65.28,
     "lon": -126.83,
     "text": "Norman Wells oilfield (islands in Mackenzie)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 64.7,
     "lon": -110.6,
     "text": "Ekati/Diavik diamond mines (barrenlands)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 69.0,
     "lon": -133.0,
     "text": "Permafrost (continuous, Arctic coast)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 62.83,
     "lon": -116.06,
     "text": "Snare–Yellowknife–Behchokǫ̀ (modelled corridor)",
     "sub": "115 kV modelled corridor",
     "priority": 66,
     "lift": 90
    },
    {
     "lat": 60.82,
     "lon": -115.8,
     "text": "Taltson–Fort Smith–Hay River–Fort Resolution (modelled)",
     "sub": "115 kV modelled corridor",
     "priority": 66,
     "lift": 90
    }
   ],
   "movers": []
  }
 ]
});
