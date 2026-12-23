// lib/northwest-territories/true-size.js — Northwest Territories REM connected + texture wraps final
// (Merlin, Dec 23 2026: true-size layer-by-layer, same as BC;
// REM verbatim + official patches, 1 unit = 1 metre,
// scale-to-fit zoom, wraps every layer, REM connected final.
// Honest modelled vs surveyed in infoLines; evidence in
// ~/workspace/territories-true-size/.)
import { makeTerritory } from '../provinces/territory-engine.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const NORTHWEST_TERRITORIES_TRUE_SIZE = withPopulationTraffic(makeTerritory({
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
  "Layer 7 power + dams + water/sewer underground: two hydro grids only — Snare 30 MW + Bluefish 6.6 MW (North Slave), Taltson 18 MW (South Slave); most other communities diesel islands, Norman Wells/Inuvik gas, Inuvik wind 3.5 MW, Colville solar-diesel hybrid; modelled corridors; utilidors/trucked water honesty; underground Giant/Con mines, Norman Wells oilfield, diamond mines, permafrost; Norman Wells pipeline modelled corridor. Capacity published, never live.",
  "Layer 8 built + addresses: Legislative Assembly, Prince of Wales Northern Heritage Centre, Giant Mine headframe, Inuvik Igloo Church, Ibyuk Pingo 49 m; modelled clusters by population (archetypes not footprints); named streets with modelled address ranges.",
  "Layer 9 nature: Nahanni/Wood Buffalo/Tuktut Nogait/Aulavik/Thaidene Nëné/Nááts’ihch’oh national parks + territorial parks at researched areas (simplified discs), small modelled Hay River farms, boreal/tundra zones, campground picnic tables labelled estimates.",
  "Airports layer (critical north): 18 airports incl. Yellowknife 2,286 m, Inuvik/Hay River/Fort Smith/Norman Wells/Fort Simpson 1,829 m, gravel community strips representative; 27 GNWT airports exist, this is researched subset. Modelled routes 737/ATR/Twin Otter at true cruise speeds incl. Edmonton/Whitehorse gateways — not live/timetable/navigation. Many communities are fly-in only in summer.",
  "Layer 10 life: modelled traffic incl. seasonal winter road to diamond mines at 30 km/h (labelled seasonal), Mackenzie/Great Slave barges, people density, 7 habitat patterns (caribou, bison, polar bear, musk ox, whooping crane, beluga, gyrfalcon), climate normals Yellowknife/Inuvik/Fort Smith, true local time.",
  "REM connected + wraps final: REM directory in-world (33 = 24 REM + 9 patches cyan), type filter, target-lock, FLY THERE, MAP SEARCH cross-check only. Every layer wrapped mirrored (BC inventory + northern surfaces), dashed symbol lines, no bare surfaces, no magenta."
 ],
 "layerTitle": "1 unit = 1 metre · Northwest Territories REM connected + texture wraps final",
 "layerHeading": "REM connected + texture wraps final — true-size, scale-to-fit zoom, REM register.",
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
  },
  {
   "id": "built",
   "color": "#e8e4d8",
   "markers": [
    {
     "lat": 62.46,
     "lon": -114.38,
     "w": 70,
     "d": 70,
     "h": 18,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 62.457,
     "lon": -114.383,
     "w": 70,
     "d": 70,
     "h": 15,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 62.5,
     "lon": -114.35,
     "w": 70,
     "d": 70,
     "h": 35,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 68.358,
     "lon": -133.722,
     "w": 70,
     "d": 70,
     "h": 18,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 69.4,
     "lon": -133.08,
     "w": 70,
     "d": 70,
     "h": 49,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 62.44751584049724,
     "lon": -114.39175342703894,
     "w": 16.86586115974933,
     "d": 21.836891498416662,
     "h": 6.581348456166443,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45123195743615,
     "lon": -114.40721731610513,
     "w": 30.34512734413147,
     "d": 31.71556459646672,
     "h": 8.829589879449324,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.455333132391004,
     "lon": -114.36556604491622,
     "w": 15.55450666602701,
     "d": 22.415055019780993,
     "h": 6.266688384265331,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46745658970565,
     "lon": -114.37311201206523,
     "w": 31.511030601337552,
     "d": 18.23763256985694,
     "h": 5.044428217483028,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45622367335621,
     "lon": -114.38741726803782,
     "w": 20.571337685920298,
     "d": 14.456197276711464,
     "h": 27.537325107496635,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45683786151295,
     "lon": -114.39108420519217,
     "w": 20.05870746448636,
     "d": 34.05612143035978,
     "h": 6.343611956489367,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.467306210937316,
     "lon": -114.35361688686434,
     "w": 23.798752467148006,
     "d": 33.47931271977723,
     "h": 5.064913251112881,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45738780546752,
     "lon": -114.38397401979753,
     "w": 22.28051549755037,
     "d": 28.00571805331856,
     "h": 36.17697645577822,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.450583653941685,
     "lon": -114.3670788866904,
     "w": 15.000494052655995,
     "d": 23.63784957304597,
     "h": 5.006647551251449,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4371107979009,
     "lon": -114.37047577207481,
     "w": 15.990610398352146,
     "d": 21.437242622487247,
     "h": 7.84311697366132,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.443394516270324,
     "lon": -114.36968892536332,
     "w": 17.115694775246084,
     "d": 25.251028498634696,
     "h": 5.231415049205411,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45294767446045,
     "lon": -114.39609249392613,
     "w": 31.789785170927644,
     "d": 17.39371216762811,
     "h": 33.86897893797618,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.458775450173704,
     "lon": -114.39250671922036,
     "w": 21.429690771736205,
     "d": 20.24684339016676,
     "h": 8.167970559600523,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45136359255471,
     "lon": -114.34266757884012,
     "w": 19.43828048929572,
     "d": 34.52401396539062,
     "h": 27.557407823754673,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.43654962759387,
     "lon": -114.37614680658127,
     "w": 30.45607917290181,
     "d": 26.22426382638514,
     "h": 18.755269524095624,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44909505229188,
     "lon": -114.36627382621691,
     "w": 24.23939828388393,
     "d": 31.892880209721625,
     "h": 8.482610063532405,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46224223506639,
     "lon": -114.36982342205779,
     "w": 18.602771875448525,
     "d": 23.81481496617198,
     "h": 11.997659254485615,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.448130578240324,
     "lon": -114.35736310294276,
     "w": 32.87190683186054,
     "d": 31.177886608056724,
     "h": 9.482878930433273,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44414455282184,
     "lon": -114.37102097027258,
     "w": 17.33933105226606,
     "d": 32.27761691622436,
     "h": 34.83070295613671,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46568293088118,
     "lon": -114.36176782657977,
     "w": 31.425631882622838,
     "d": 34.232478809542954,
     "h": 6.738339415085761,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46122132141974,
     "lon": -114.35850029676077,
     "w": 25.883652807213366,
     "d": 21.047121852636337,
     "h": 8.482242119081087,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46490419829275,
     "lon": -114.37343922169252,
     "w": 22.74228459969163,
     "d": 35.88856182154268,
     "h": 20.481905528765807,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45797200644635,
     "lon": -114.36874257052551,
     "w": 17.63309663068503,
     "d": 30.51919342763722,
     "h": 5.016881429132447,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46069079549221,
     "lon": -114.37839923022253,
     "w": 19.792483350262046,
     "d": 33.42296882066876,
     "h": 5.094083460065149,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4715705150068,
     "lon": -114.3633328308596,
     "w": 17.92843956220895,
     "d": 21.9588292427361,
     "h": 23.998707285262693,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44337262991117,
     "lon": -114.39427657246137,
     "w": 32.980082623660564,
     "d": 16.569157014600933,
     "h": 7.542855379212682,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.441406563697996,
     "lon": -114.38340851427354,
     "w": 35.50856521632522,
     "d": 24.291733419522643,
     "h": 8.969546262869642,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4669948385963,
     "lon": -114.39078687409776,
     "w": 30.20632860995829,
     "d": 20.568759460933506,
     "h": 26.524314570959906,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45962698638438,
     "lon": -114.40109838719457,
     "w": 19.439579077996314,
     "d": 32.9521025493741,
     "h": 11.793129367668207,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44727501157648,
     "lon": -114.38895293352186,
     "w": 19.499017219990492,
     "d": 18.777152999304235,
     "h": 6.760415879697118,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46497731847117,
     "lon": -114.38322056309221,
     "w": 14.634072723798454,
     "d": 31.15039455331862,
     "h": 6.535774801490553,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46327614059673,
     "lon": -114.3755539943714,
     "w": 23.265736578032374,
     "d": 16.012983703054488,
     "h": 10.123809141357032,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.43647110698903,
     "lon": -114.36363739244089,
     "w": 35.5645408751443,
     "d": 23.14750623330474,
     "h": 9.033359738528368,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.43718984501012,
     "lon": -114.38458753540907,
     "w": 21.01543226838112,
     "d": 20.423622506670654,
     "h": 16.168576461969693,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44838229627452,
     "lon": -114.37627671929776,
     "w": 22.66948643978685,
     "d": 14.6256915461272,
     "h": 5.1018468932505785,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45082303254138,
     "lon": -114.40668047352868,
     "w": 17.95893986709416,
     "d": 15.376804915256798,
     "h": 5.000202310837181,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.47048753513573,
     "lon": -114.3782119285689,
     "w": 34.50152994785458,
     "d": 15.281708881258965,
     "h": 16.151607064919617,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44809959402382,
     "lon": -114.36852912183123,
     "w": 16.496785540133715,
     "d": 15.033239952288568,
     "h": 11.042387462123362,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.452430855076926,
     "lon": -114.37978834723565,
     "w": 20.123871038667858,
     "d": 29.584091873839498,
     "h": 5.114701415564448,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46297466153641,
     "lon": -114.35716309211432,
     "w": 22.48146173916757,
     "d": 29.05575475189835,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45335972174617,
     "lon": -114.34772611782978,
     "w": 33.87473090458661,
     "d": 25.4840945340693,
     "h": 5.802577547304126,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44959699878772,
     "lon": -114.40018266339068,
     "w": 18.55154127627611,
     "d": 28.61757245194167,
     "h": 5.0000567735488115,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45726618793548,
     "lon": -114.39333154746014,
     "w": 29.638935848139226,
     "d": 35.99876772426069,
     "h": 35.79440738691035,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.450036096126134,
     "lon": -114.35208175081956,
     "w": 15.026399308815598,
     "d": 24.73560229409486,
     "h": 20.59810529327715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.450483533596646,
     "lon": -114.4088250615409,
     "w": 23.441583358682692,
     "d": 27.244780264794827,
     "h": 5.087604365453651,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45075314669051,
     "lon": -114.36692938018356,
     "w": 17.072969015687704,
     "d": 28.22415208723396,
     "h": 12.32232351217437,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45199211894729,
     "lon": -114.36487738797172,
     "w": 14.760763364844024,
     "d": 34.94300420023501,
     "h": 13.113619315279069,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46186753919531,
     "lon": -114.35149091513541,
     "w": 23.359862996265292,
     "d": 33.49025444034487,
     "h": 9.358525374810169,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46190284051519,
     "lon": -114.33827025289487,
     "w": 17.694588568992913,
     "d": 15.88654000684619,
     "h": 5.6872866536649,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46755188895748,
     "lon": -114.37299493394988,
     "w": 14.44934867322445,
     "d": 21.22382942121476,
     "h": 23.41033123722993,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44820133735414,
     "lon": -114.36645942837242,
     "w": 20.26231901999563,
     "d": 25.618763772770762,
     "h": 5.529071782033457,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4450328508247,
     "lon": -114.38680839540407,
     "w": 32.994072230532765,
     "d": 31.024187547154725,
     "h": 15.592683040494753,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45945817840068,
     "lon": -114.39717206203397,
     "w": 14.920147330500185,
     "d": 18.853134632110596,
     "h": 9.194822016482952,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4562886281171,
     "lon": -114.35357458095788,
     "w": 30.653081867843866,
     "d": 17.398908264003694,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46218496627949,
     "lon": -114.38557160415516,
     "w": 15.079242195002735,
     "d": 19.23290698416531,
     "h": 17.14787938964184,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44881486282067,
     "lon": -114.34019131055877,
     "w": 14.770607402548194,
     "d": 30.621910319663584,
     "h": 6.339557488691991,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46812014059673,
     "lon": -114.36495944420894,
     "w": 24.276929114945233,
     "d": 18.126548279076815,
     "h": 19.312404711134032,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45706541158067,
     "lon": -114.40500436820345,
     "w": 33.52120950073004,
     "d": 20.894561688415706,
     "h": 5.169831220222783,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46533140306224,
     "lon": -114.34716006475361,
     "w": 33.92141848709434,
     "d": 26.53356940113008,
     "h": 31.09992805159878,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45915122197973,
     "lon": -114.33709099199413,
     "w": 21.666318068280816,
     "d": 21.36695795226842,
     "h": 23.864016171647304,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44387526380314,
     "lon": -114.39192003524893,
     "w": 25.45627246145159,
     "d": 26.08563093096018,
     "h": 7.278242471972311,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44308077517226,
     "lon": -114.34041317135284,
     "w": 24.539835583418608,
     "d": 32.09602929558605,
     "h": 5.233805314866747,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45329820888197,
     "lon": -114.33541352540466,
     "w": 14.62283322494477,
     "d": 34.81919481791556,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45170592152249,
     "lon": -114.3471356089817,
     "w": 29.634387401863933,
     "d": 34.19291751924902,
     "h": 9.908593857405826,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44608171321336,
     "lon": -114.3454727899779,
     "w": 22.487116617150605,
     "d": 17.11864724382758,
     "h": 7.3208538758563355,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44997008636345,
     "lon": -114.39715938119414,
     "w": 15.444957315921783,
     "d": 28.49409573059529,
     "h": 5.643359569344893,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46393233286304,
     "lon": -114.34392420151873,
     "w": 15.292206234298646,
     "d": 23.232724709436297,
     "h": 11.455554462864523,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46353986149904,
     "lon": -114.38723056299352,
     "w": 22.293052898719907,
     "d": 35.32898461539298,
     "h": 5.006510393829009,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45179197306728,
     "lon": -114.36416494421815,
     "w": 34.24796442780644,
     "d": 22.30223162472248,
     "h": 5.061956996854599,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.465553910185825,
     "lon": -114.39469681935111,
     "w": 15.952201414853334,
     "d": 14.601350448094308,
     "h": 5.001133254387906,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.436772800342325,
     "lon": -114.37243602348912,
     "w": 32.32690785359591,
     "d": 32.15344393439591,
     "h": 26.478622437770188,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.464805523279765,
     "lon": -114.34693569219145,
     "w": 16.274483328685164,
     "d": 17.702551246620715,
     "h": 5.25207564081219,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45175155072046,
     "lon": -114.34051574295317,
     "w": 29.24837647844106,
     "d": 23.459249559789896,
     "h": 5.00430972553083,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44143397507054,
     "lon": -114.35927646174997,
     "w": 31.927966691553593,
     "d": 21.981728727929294,
     "h": 5.027866250593971,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46199703049046,
     "lon": -114.39525315490734,
     "w": 15.352656199596822,
     "d": 27.49898268841207,
     "h": 14.295298086292833,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.467116579024434,
     "lon": -114.3664404814595,
     "w": 21.046311939135194,
     "d": 33.86132497061044,
     "h": 10.051903143687607,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.455502636023084,
     "lon": -114.39596854916522,
     "w": 21.242496483959258,
     "d": 19.90806519240141,
     "h": 5.628500453488528,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.459941165658734,
     "lon": -114.36207408854527,
     "w": 18.314472880214453,
     "d": 17.45583394076675,
     "h": 5.585927764400097,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44812306722752,
     "lon": -114.3748496226642,
     "w": 26.151495683006942,
     "d": 15.749974707141519,
     "h": 20.194291552170633,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.464864612931756,
     "lon": -114.35944510801252,
     "w": 26.018325908109546,
     "d": 34.97747928742319,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.465328715112975,
     "lon": -114.36191157583738,
     "w": 25.23710792977363,
     "d": 14.215715151280165,
     "h": 8.634692323052272,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.443037178507446,
     "lon": -114.34468234826807,
     "w": 28.12121571600437,
     "d": 18.544541063718498,
     "h": 8.78061034318595,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.43772022074767,
     "lon": -114.37524943380718,
     "w": 15.640556774102151,
     "d": 18.509871719405055,
     "h": 6.401946443242839,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45016482593846,
     "lon": -114.39631771060996,
     "w": 30.746812047436833,
     "d": 29.496335280127823,
     "h": 13.218428028065285,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4459137086811,
     "lon": -114.33983277854443,
     "w": 24.456721962429583,
     "d": 26.26748862862587,
     "h": 32.509235759694675,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.462909476981785,
     "lon": -114.34080229827597,
     "w": 17.79532826319337,
     "d": 22.21338144596666,
     "h": 18.64708611424809,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.464013156767344,
     "lon": -114.35164734970671,
     "w": 23.96409701835364,
     "d": 32.41241415031254,
     "h": 6.657755286992657,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45895419951588,
     "lon": -114.34596358557012,
     "w": 35.04905875585973,
     "d": 29.99207450542599,
     "h": 36.70577849697153,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.452547096411536,
     "lon": -114.39038144207014,
     "w": 21.828196530230343,
     "d": 35.965413708239794,
     "h": 20.057445143720678,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46719181543237,
     "lon": -114.35596155973765,
     "w": 34.28334849327803,
     "d": 23.980208824388683,
     "h": 16.933088279969837,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44667450282104,
     "lon": -114.37643424974362,
     "w": 35.761323302052915,
     "d": 23.189258074387908,
     "h": 6.384392273053187,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.464876842035814,
     "lon": -114.39431324549423,
     "w": 26.84051422215998,
     "d": 15.792983134277165,
     "h": 5.373596850785743,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.43682315645365,
     "lon": -114.36864040664157,
     "w": 18.547386773861945,
     "d": 29.86814994364977,
     "h": 5.189532183180341,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44543429782582,
     "lon": -114.37054723681423,
     "w": 24.09689311310649,
     "d": 19.448646589182317,
     "h": 13.74332945561925,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45292724853959,
     "lon": -114.34286124937809,
     "w": 31.67249536793679,
     "d": 35.71025841869414,
     "h": 15.245505430459561,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46273578128513,
     "lon": -114.38456897642168,
     "w": 16.50710087828338,
     "d": 17.938727342523634,
     "h": 27.6683670483635,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.459021074017805,
     "lon": -114.33923200185413,
     "w": 15.290326667018235,
     "d": 30.08478718623519,
     "h": 5.00441549726604,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45430706532709,
     "lon": -114.3972549191859,
     "w": 33.694737643003464,
     "d": 23.32981629949063,
     "h": 5.130014801018247,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46430650719127,
     "lon": -114.36133214211368,
     "w": 18.145810580812395,
     "d": 28.808908415958285,
     "h": 14.599564941460839,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.450923194102955,
     "lon": -114.3670208681665,
     "w": 23.625186102464795,
     "d": 26.032159951515496,
     "h": 14.76418191226201,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44688540292805,
     "lon": -114.38034896285666,
     "w": 32.631441907025874,
     "d": 16.735050663352013,
     "h": 5.065672354666645,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46566816065292,
     "lon": -114.34498689213216,
     "w": 19.49380274489522,
     "d": 20.014847449027002,
     "h": 10.131178047392648,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46417962423799,
     "lon": -114.36958736564989,
     "w": 26.60756994318217,
     "d": 22.70543530769646,
     "h": 11.57076443339009,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4426350686829,
     "lon": -114.36757921566148,
     "w": 20.84170917235315,
     "d": 21.54815831873566,
     "h": 24.44299689780533,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.460469385210665,
     "lon": -114.39502079491874,
     "w": 26.231294055469334,
     "d": 18.288412306457758,
     "h": 18.57776194698019,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.441185886515626,
     "lon": -114.35423641748243,
     "w": 14.82154680043459,
     "d": 34.76066848170012,
     "h": 30.27300180375659,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4643549511691,
     "lon": -114.38667148491456,
     "w": 18.05812536086887,
     "d": 35.84005229733884,
     "h": 33.60788681733956,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45921765701035,
     "lon": -114.40311520362636,
     "w": 26.72696446813643,
     "d": 35.16199347842485,
     "h": 6.968127542797006,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46983657428578,
     "lon": -114.3714819039665,
     "w": 23.3563559288159,
     "d": 17.094608329236507,
     "h": 5.00000004987146,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46328034060908,
     "lon": -114.38016866696611,
     "w": 26.122264739125967,
     "d": 19.551579057238996,
     "h": 5.615039362415332,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4422166442778,
     "lon": -114.39370161739187,
     "w": 14.156108158640563,
     "d": 24.92886675335467,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45497679324222,
     "lon": -114.3595812908404,
     "w": 22.41254092566669,
     "d": 26.659730532206595,
     "h": 5.190930901660425,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.452699809660274,
     "lon": -114.34613705782708,
     "w": 26.293318239040673,
     "d": 32.418063055723906,
     "h": 15.064012719868298,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46517601426403,
     "lon": -114.36188892978939,
     "w": 31.72979311645031,
     "d": 28.69910356681794,
     "h": 23.936754426807706,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46683441838327,
     "lon": -114.39175099581317,
     "w": 16.853438845835626,
     "d": 31.05494466237724,
     "h": 5.248436660693828,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.469895703798464,
     "lon": -114.35532755567488,
     "w": 15.826917739585042,
     "d": 34.99316028971225,
     "h": 28.245217002295664,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45367815028985,
     "lon": -114.40481922111663,
     "w": 31.22042748425156,
     "d": 28.28871899843216,
     "h": 35.07978695571177,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45276742238767,
     "lon": -114.37544897441126,
     "w": 27.519121441990137,
     "d": 26.24262589868158,
     "h": 20.86864063046154,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46897186928896,
     "lon": -114.37154964281075,
     "w": 15.64361813198775,
     "d": 19.607031332328916,
     "h": 5.104081348903569,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45387097510138,
     "lon": -114.3836742350255,
     "w": 16.341216316446662,
     "d": 23.041762159205973,
     "h": 5.146817001378913,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.450388412643136,
     "lon": -114.3828649457093,
     "w": 16.098355089314282,
     "d": 30.48177318647504,
     "h": 5.393573085546339,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45285839325449,
     "lon": -114.38624998335199,
     "w": 30.74940975755453,
     "d": 20.213305453769863,
     "h": 5.000890222847217,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44326614754628,
     "lon": -114.3998044971358,
     "w": 18.48579919245094,
     "d": 34.878428345546126,
     "h": 31.579537604990982,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45424614940192,
     "lon": -114.36843692481263,
     "w": 23.637608477845788,
     "d": 18.644198288209736,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.450119148865646,
     "lon": -114.36118617191184,
     "w": 26.143097796477377,
     "d": 33.938819743692875,
     "h": 31.996244774210854,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46347077280176,
     "lon": -114.40422920627027,
     "w": 30.410912465304136,
     "d": 19.823774411343038,
     "h": 15.809867521897202,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.453491522064304,
     "lon": -114.39890989117964,
     "w": 31.467141184024513,
     "d": 25.13852676190436,
     "h": 6.44103023949682,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.470593348987755,
     "lon": -114.38693823956572,
     "w": 35.61288091354072,
     "d": 20.461838954128325,
     "h": 6.234020229667392,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.451618932045186,
     "lon": -114.35619075707253,
     "w": 34.44340930599719,
     "d": 18.942898716777563,
     "h": 8.993035026082524,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45061816157501,
     "lon": -114.34565989149598,
     "w": 15.38830840587616,
     "d": 26.646116244606674,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44279081558733,
     "lon": -114.37866008067346,
     "w": 33.265944010578096,
     "d": 24.989496571943164,
     "h": 5.851628632580047,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.460219826840074,
     "lon": -114.40092705678232,
     "w": 25.129655884578824,
     "d": 28.236819204874337,
     "h": 15.203653659100095,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45655698633739,
     "lon": -114.34050326841663,
     "w": 14.285263166762888,
     "d": 31.35995115339756,
     "h": 5.250562542748579,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45318628892153,
     "lon": -114.39454448372712,
     "w": 24.75293718650937,
     "d": 17.84062548633665,
     "h": 35.3246201655065,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45252520959105,
     "lon": -114.36103210205941,
     "w": 23.47806433867663,
     "d": 28.820632399991155,
     "h": 5.0112104233420425,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46289884472061,
     "lon": -114.38470666572503,
     "w": 22.427768176421523,
     "d": 18.00712674949318,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44535820042893,
     "lon": -114.40518176170822,
     "w": 32.74584691692144,
     "d": 29.259180430322886,
     "h": 17.787669330003965,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44930516143093,
     "lon": -114.35065245289712,
     "w": 21.4964417591691,
     "d": 22.497848744504154,
     "h": 5.993397768829123,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.446204319098236,
     "lon": -114.34123187535609,
     "w": 14.869112863205373,
     "d": 22.172855457291007,
     "h": 5.845268090464253,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45032805459794,
     "lon": -114.33775221319605,
     "w": 33.008298302069306,
     "d": 23.841221098788083,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.453749000952925,
     "lon": -114.36738644325331,
     "w": 32.11958747450262,
     "d": 23.22481983155012,
     "h": 5.152006633336096,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4699979956086,
     "lon": -114.3876696796976,
     "w": 18.018317248672247,
     "d": 29.156406967900693,
     "h": 5.343028871008347,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.449543953323634,
     "lon": -114.38681924190767,
     "w": 26.614932822994888,
     "d": 32.82587174512446,
     "h": 10.336206912551695,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45565954528239,
     "lon": -114.39061976402944,
     "w": 15.802761955186725,
     "d": 14.654683955945075,
     "h": 7.660457957806562,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.451716393363284,
     "lon": -114.409370287421,
     "w": 32.738707778044045,
     "d": 14.671806376427412,
     "h": 7.421962206929605,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44739957608838,
     "lon": -114.38901214027331,
     "w": 34.67986603081226,
     "d": 23.559098961763084,
     "h": 21.958522806688535,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46243255709512,
     "lon": -114.39587921847057,
     "w": 14.592859766446054,
     "d": 30.420486507937312,
     "h": 14.56954574761109,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46030059096021,
     "lon": -114.34551269561537,
     "w": 25.43995571322739,
     "d": 35.671400857158005,
     "h": 10.350870713037981,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.465432332823944,
     "lon": -114.36910616310995,
     "w": 27.750814677216113,
     "d": 17.477860897779465,
     "h": 6.982263990722814,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.466883863418396,
     "lon": -114.3827461558043,
     "w": 33.73705906048417,
     "d": 26.709786153398454,
     "h": 5.112416596881073,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44595449730098,
     "lon": -114.36037382988378,
     "w": 15.786262567155063,
     "d": 20.42857493646443,
     "h": 8.483650182567398,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.442488840895535,
     "lon": -114.34329741791502,
     "w": 17.422958990558982,
     "d": 17.091774062253535,
     "h": 5.063331714553651,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4527692033745,
     "lon": -114.38479117696272,
     "w": 17.41601807344705,
     "d": 19.24447437003255,
     "h": 15.472834840512721,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.461568176716234,
     "lon": -114.38731962335157,
     "w": 25.96480344980955,
     "d": 14.293558607809246,
     "h": 5.00000067784156,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.451542809466794,
     "lon": -114.36032722376981,
     "w": 24.86486568953842,
     "d": 29.283209120854735,
     "h": 8.933078714676768,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.454581908871965,
     "lon": -114.33303905864923,
     "w": 14.028792241588235,
     "d": 27.530466695316136,
     "h": 8.966829230817297,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.469371531075964,
     "lon": -114.3694584840979,
     "w": 25.48608131054789,
     "d": 35.4993004873395,
     "h": 5.115308871128314,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.450057179631095,
     "lon": -114.38607806875139,
     "w": 30.28511629626155,
     "d": 27.522682293318212,
     "h": 11.149186601697991,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46276798172891,
     "lon": -114.35985640537312,
     "w": 34.00335270445794,
     "d": 18.48144125379622,
     "h": 7.869247602861765,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.451895843548506,
     "lon": -114.38288434258293,
     "w": 19.74323141388595,
     "d": 22.786178135313094,
     "h": 17.985551762761894,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45376314402192,
     "lon": -114.35452828492113,
     "w": 17.22810281533748,
     "d": 25.152454491704702,
     "h": 23.94773216918157,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.464329484684136,
     "lon": -114.4013725251248,
     "w": 17.71170476078987,
     "d": 26.47082759719342,
     "h": 5.021636412875353,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46392233911968,
     "lon": -114.39301442629971,
     "w": 18.00075105484575,
     "d": 18.472243083640933,
     "h": 5.621591247071612,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44005757446612,
     "lon": -114.36427641911006,
     "w": 32.043278651311994,
     "d": 21.505950656719506,
     "h": 8.181814383436624,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44344390157281,
     "lon": -114.39678288805187,
     "w": 23.65522898826748,
     "d": 18.519218251109123,
     "h": 8.004765206720755,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45297287219951,
     "lon": -114.38006952635416,
     "w": 25.923452395945787,
     "d": 15.958079091273248,
     "h": 8.07921037753068,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46896046381339,
     "lon": -114.37054376028425,
     "w": 31.763098071329296,
     "d": 14.142101617529988,
     "h": 8.012788618237888,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44335412412913,
     "lon": -114.35951560759734,
     "w": 20.33978924714029,
     "d": 22.306507320143282,
     "h": 25.5316375292132,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46155579917323,
     "lon": -114.39750707391144,
     "w": 17.526898344047368,
     "d": 28.22165158763528,
     "h": 10.74241216167314,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.459924745386914,
     "lon": -114.39914481145632,
     "w": 25.77931172400713,
     "d": 17.04922654759139,
     "h": 5.000076657066063,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44364530718558,
     "lon": -114.38382712584625,
     "w": 26.21188823785633,
     "d": 26.71077107451856,
     "h": 5.016523718914917,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45629435174412,
     "lon": -114.37983711241688,
     "w": 20.892754847183824,
     "d": 21.915121112950146,
     "h": 6.811471557041574,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45284153733525,
     "lon": -114.35870856209286,
     "w": 21.681116902269423,
     "d": 28.28160985559225,
     "h": 5.052200551736988,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44154906443537,
     "lon": -114.38688706827585,
     "w": 34.08710306510329,
     "d": 18.227837204001844,
     "h": 37.59904901122959,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44487026345069,
     "lon": -114.34894231500901,
     "w": 33.680801707319915,
     "d": 33.84968108870089,
     "h": 32.039740861221574,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46043276917226,
     "lon": -114.34598067739044,
     "w": 22.51174290291965,
     "d": 20.892515339888632,
     "h": 35.29546709440151,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.452088692872444,
     "lon": -114.39856605629092,
     "w": 17.261264828033745,
     "d": 33.717667769640684,
     "h": 7.50006126377076,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4517685547776,
     "lon": -114.3763409099491,
     "w": 31.938719615340233,
     "d": 29.30860927980393,
     "h": 5.0238816590546795,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.453003321959905,
     "lon": -114.38717060236368,
     "w": 20.863214067183435,
     "d": 18.835501162335277,
     "h": 6.518356346754583,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.458785342369175,
     "lon": -114.35145838897621,
     "w": 32.85399237461388,
     "d": 24.50029526371509,
     "h": 5.313879649952745,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46250692260867,
     "lon": -114.38013079512318,
     "w": 22.399934322573245,
     "d": 15.958449482917786,
     "h": 15.326900001106504,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45570739224458,
     "lon": -114.39960174431023,
     "w": 28.92423877492547,
     "d": 20.15050674136728,
     "h": 5.166639346892708,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45867260524271,
     "lon": -114.40369425429517,
     "w": 16.37298735510558,
     "d": 32.55136136896908,
     "h": 5.001568415418715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.448212188641435,
     "lon": -114.38766693924563,
     "w": 22.132665684446692,
     "d": 35.275410995818675,
     "h": 36.781143578948125,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46087744619658,
     "lon": -114.34826749587472,
     "w": 18.922298763878644,
     "d": 16.384864915162325,
     "h": 13.576407628174366,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45219756372537,
     "lon": -114.38138218133379,
     "w": 30.537439726293087,
     "d": 21.23317531775683,
     "h": 5.057557516160192,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44340132124772,
     "lon": -114.38564247836287,
     "w": 30.98104232456535,
     "d": 31.148229306563735,
     "h": 27.04924971125471,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4524024150048,
     "lon": -114.37734439864711,
     "w": 24.047756919637322,
     "d": 22.874151636846364,
     "h": 9.723367365375509,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45942047814574,
     "lon": -114.3656078168683,
     "w": 31.631513097323477,
     "d": 17.313752330839634,
     "h": 5.043599194195302,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45279716902397,
     "lon": -114.3786888097932,
     "w": 29.085227262228727,
     "d": 14.159139766357839,
     "h": 19.181304243381,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4512542088641,
     "lon": -114.34494034007763,
     "w": 25.590211960487068,
     "d": 33.17894330061972,
     "h": 13.8505696324442,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45042799058886,
     "lon": -114.3920587020235,
     "w": 24.75215628556907,
     "d": 21.74817066732794,
     "h": 19.0076675270236,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.467950169881014,
     "lon": -114.36957038704652,
     "w": 15.738645476289093,
     "d": 20.735427167266607,
     "h": 5.496641435077081,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.465803742991426,
     "lon": -114.38202388212298,
     "w": 17.4134618639946,
     "d": 21.14428238850087,
     "h": 10.855495915111511,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.43727750877669,
     "lon": -114.36442842575305,
     "w": 17.010876244865358,
     "d": 29.017401857301593,
     "h": 5.113248801553537,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44524778699212,
     "lon": -114.3475984557331,
     "w": 29.665370808914304,
     "d": 34.215042588301,
     "h": 27.091933218794935,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.469768229104425,
     "lon": -114.3667530595155,
     "w": 32.99964015278965,
     "d": 26.117637112736702,
     "h": 11.267070057496397,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45138675312492,
     "lon": -114.37225749019747,
     "w": 35.76169602945447,
     "d": 21.5591027950868,
     "h": 7.47559797318113,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4459009153157,
     "lon": -114.35982873461852,
     "w": 26.599878172390163,
     "d": 32.37540936656296,
     "h": 5.011998456700897,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45521377832033,
     "lon": -114.34782896157516,
     "w": 26.947401290759444,
     "d": 21.48585081193596,
     "h": 8.435529848799035,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.454942148423356,
     "lon": -114.39845569928102,
     "w": 20.121811618097126,
     "d": 27.588423434644938,
     "h": 27.589116283683612,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45292574355548,
     "lon": -114.3722335533246,
     "w": 31.059316851198673,
     "d": 16.583258922211826,
     "h": 7.284285071712458,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45781817864873,
     "lon": -114.34528250830633,
     "w": 27.825221016071737,
     "d": 14.729678055271506,
     "h": 9.05765152570633,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44661222635626,
     "lon": -114.37616625501259,
     "w": 17.44527550972998,
     "d": 34.21230680216104,
     "h": 5.133827427668728,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.438291284903954,
     "lon": -114.39100842482898,
     "w": 26.0023699933663,
     "d": 29.810388557612896,
     "h": 26.988538550076402,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45498007904764,
     "lon": -114.37471777002229,
     "w": 22.975594844669104,
     "d": 24.035889296792448,
     "h": 10.88458006763193,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46838691440394,
     "lon": -114.37052945408882,
     "w": 15.819046842865646,
     "d": 24.471486190333962,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46751386983653,
     "lon": -114.36464642625168,
     "w": 27.924737675115466,
     "d": 17.115900465287268,
     "h": 36.0817939558647,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.457890259255635,
     "lon": -114.37975745404978,
     "w": 23.361477670259774,
     "d": 26.858869891613722,
     "h": 7.907725712325104,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4387336217787,
     "lon": -114.37054893308348,
     "w": 26.036139026284218,
     "d": 16.444216552190483,
     "h": 5.228054136952691,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46699250059668,
     "lon": -114.37646658859842,
     "w": 24.98139627929777,
     "d": 33.59149253182113,
     "h": 26.989815533859744,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46779590641049,
     "lon": -114.37902147922154,
     "w": 35.39959412999451,
     "d": 21.2615817906335,
     "h": 37.626493962743396,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.46377063066934,
     "lon": -114.35032462169464,
     "w": 17.332337201572955,
     "d": 31.416519910097122,
     "h": 20.933317651084856,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44428635851568,
     "lon": -114.34179262304978,
     "w": 24.118258241564035,
     "d": 24.41293219383806,
     "h": 5.962385633740015,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45453483635853,
     "lon": -114.36281623771593,
     "w": 19.697249527089298,
     "d": 33.71220703609288,
     "h": 37.84,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.44659596900483,
     "lon": -114.3610187502138,
     "w": 27.371215304359794,
     "d": 28.538473741151392,
     "h": 18.898331556096903,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45141393839888,
     "lon": -114.37414977680498,
     "w": 18.570810441859066,
     "d": 32.59679247811437,
     "h": 21.61499079721703,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.453077360628285,
     "lon": -114.33702508605043,
     "w": 18.63772874325514,
     "d": 22.35686261486262,
     "h": 13.052283937967669,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.43958160759365,
     "lon": -114.37972528390725,
     "w": 34.229348628781736,
     "d": 34.280617808923125,
     "h": 12.669484461789036,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.45576987252269,
     "lon": -114.37401156765137,
     "w": 15.79069391824305,
     "d": 33.91011639405042,
     "h": 6.932537218919162,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00885792796653,
     "lon": -111.87875696901459,
     "w": 31.447068938054144,
     "d": 35.70883543044329,
     "h": 6.918635230345805,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00780824682355,
     "lon": -111.87457061299705,
     "w": 28.73946801945567,
     "d": 16.65941636171192,
     "h": 11.767142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00605900690186,
     "lon": -111.88140306416146,
     "w": 24.8493009833619,
     "d": 22.733474308624864,
     "h": 11.767142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00465768475628,
     "lon": -111.88207408350709,
     "w": 31.556159434840083,
     "d": 29.996742331422865,
     "h": 5.004987273050735,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00738690001509,
     "lon": -111.88531656879051,
     "w": 20.881775570102036,
     "d": 18.276289399713278,
     "h": 5.017479874304851,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.008842035000406,
     "lon": -111.87863466351001,
     "w": 20.80461487174034,
     "d": 19.31931264977902,
     "h": 5.022558536959257,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00624062252329,
     "lon": -111.88563452342134,
     "w": 30.26946411188692,
     "d": 23.447726799175143,
     "h": 5.7047982380611035,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.005015893203854,
     "lon": -111.8726035376081,
     "w": 27.357748763635755,
     "d": 33.55208328086883,
     "h": 5.026362819868119,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00476582694911,
     "lon": -111.87985494305057,
     "w": 30.3892974415794,
     "d": 21.622492894530296,
     "h": 11.767142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00731061455831,
     "lon": -111.87699507030594,
     "w": 19.586515743285418,
     "d": 19.148091129027307,
     "h": 5.949628865607817,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00268084154065,
     "lon": -111.87292025361103,
     "w": 15.438111673109233,
     "d": 29.288622053340077,
     "h": 9.847190003446528,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00544073779835,
     "lon": -111.88760484210755,
     "w": 23.68273321352899,
     "d": 18.397208006121218,
     "h": 11.767142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00521161585962,
     "lon": -111.87892103621387,
     "w": 18.890450020320714,
     "d": 14.334593627601862,
     "h": 5.450293135731828,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.009009602766646,
     "lon": -111.87779691249031,
     "w": 26.288117296993732,
     "d": 29.580902899615467,
     "h": 6.7190633130691255,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.006582736304246,
     "lon": -111.88465712929596,
     "w": 16.7603807291016,
     "d": 30.567955305799842,
     "h": 6.510451967257819,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.005499839850096,
     "lon": -111.87683419695138,
     "w": 29.79330169595778,
     "d": 26.373891447670758,
     "h": 5.549818272958062,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00206293198204,
     "lon": -111.88264243527402,
     "w": 28.857272529043257,
     "d": 32.91906609386206,
     "h": 11.767142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.007070411590206,
     "lon": -111.87246924377352,
     "w": 17.89326524361968,
     "d": 17.163082777522504,
     "h": 5.165528724762467,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.001030056057026,
     "lon": -111.87813700386319,
     "w": 29.80750026088208,
     "d": 25.224978456273675,
     "h": 5.000007028783932,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.005225052940666,
     "lon": -111.8723313201776,
     "w": 30.489500178024173,
     "d": 34.88001511339098,
     "h": 7.844071971403551,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.00625699361398,
     "lon": -111.87619010109029,
     "w": 33.35233458597213,
     "d": 15.961135398596525,
     "h": 5.406479141726572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82372079745071,
     "lon": -115.80210109974087,
     "w": 27.06440941989422,
     "d": 31.775002810172737,
     "h": 5.110547064182357,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82777541903637,
     "lon": -115.79034801487418,
     "w": 15.576800934039056,
     "d": 15.042464522644877,
     "h": 6.452216549060739,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.824990497526024,
     "lon": -115.79650008440319,
     "w": 32.46982738561928,
     "d": 28.54949871916324,
     "h": 5.360012445734659,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82799555664769,
     "lon": -115.79466117658583,
     "w": 30.525074095465243,
     "d": 35.100607335567474,
     "h": 5.276470380739014,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82115044666028,
     "lon": -115.79022567142721,
     "w": 26.919215116649866,
     "d": 34.65770704206079,
     "h": 5.188986787080656,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82318882140807,
     "lon": -115.7966510835462,
     "w": 16.36500611435622,
     "d": 25.710428344085813,
     "h": 10.348034842242814,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.822086328545105,
     "lon": -115.80890587666822,
     "w": 21.101986756548285,
     "d": 29.63926307950169,
     "h": 6.648372944639474,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.827357927977154,
     "lon": -115.80795443560679,
     "w": 19.127666388638318,
     "d": 31.136604715138674,
     "h": 13.997142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82206544920781,
     "lon": -115.80600150794206,
     "w": 15.998580656945705,
     "d": 31.301827530376613,
     "h": 5.886539403555426,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.820764144267834,
     "lon": -115.79189672773613,
     "w": 31.317304133437574,
     "d": 23.550003534182906,
     "h": 5.07332920750027,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82478236891789,
     "lon": -115.7960106545913,
     "w": 19.41629464365542,
     "d": 28.685724248178303,
     "h": 13.704947231371648,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82667286410584,
     "lon": -115.78908682683597,
     "w": 27.61292461398989,
     "d": 22.573709942400455,
     "h": 13.188481416217998,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82091389834226,
     "lon": -115.8049689820673,
     "w": 27.73856122419238,
     "d": 27.262281610630453,
     "h": 12.548981956251039,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.827852311602584,
     "lon": -115.79080350159661,
     "w": 16.714701804332435,
     "d": 30.709975684061646,
     "h": 13.997142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.821991459825256,
     "lon": -115.80763670740768,
     "w": 34.134244767948985,
     "d": 31.99331890884787,
     "h": 6.209064549691148,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.818561538759646,
     "lon": -115.79593271005521,
     "w": 28.376731378026307,
     "d": 26.922013845294714,
     "h": 13.256313886485048,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.81980757284739,
     "lon": -115.80258789889899,
     "w": 19.7586989402771,
     "d": 17.961250412277877,
     "h": 5.5985907146598635,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.81918554514385,
     "lon": -115.79959670643727,
     "w": 35.06215918716043,
     "d": 25.648471815511584,
     "h": 5.302718156126694,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.822451143260636,
     "lon": -115.80155284070524,
     "w": 14.544728921726346,
     "d": 35.51756101567298,
     "h": 5.008235993897831,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.826015286168676,
     "lon": -115.80796427562889,
     "w": 19.70750163588673,
     "d": 24.063570752739906,
     "h": 5.112085158563766,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.825797160333394,
     "lon": -115.80382411124853,
     "w": 27.27925919368863,
     "d": 14.541938624344766,
     "h": 5.5223505657578675,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82347881931618,
     "lon": -115.7872942659648,
     "w": 16.040005604736507,
     "d": 18.712306084111333,
     "h": 7.5242808057589485,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82177893927373,
     "lon": -115.8084240225742,
     "w": 27.040413921698928,
     "d": 31.705129683949053,
     "h": 5.4396883329824846,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82443354184061,
     "lon": -115.79348757313511,
     "w": 19.00517683196813,
     "d": 15.997759822756052,
     "h": 12.907424289356065,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82863274449593,
     "lon": -115.80415420562056,
     "w": 29.979873217642307,
     "d": 30.83561551105231,
     "h": 5.15974660306532,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82412405555989,
     "lon": -115.789641123968,
     "w": 33.38113690819591,
     "d": 21.626481732353568,
     "h": 5.000495114948943,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.822522555238045,
     "lon": -115.79386299104918,
     "w": 23.12677481211722,
     "d": 34.853488330729306,
     "h": 6.63913760068459,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.819926995888416,
     "lon": -115.79752833710208,
     "w": 29.83225029055029,
     "d": 28.278052620589733,
     "h": 6.42766506413747,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82270743383041,
     "lon": -115.79799645390618,
     "w": 26.612086918205023,
     "d": 33.504437177442014,
     "h": 7.397474754413227,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.8248906864765,
     "lon": -115.79307810994999,
     "w": 32.736493992619216,
     "d": 14.706349292770028,
     "h": 7.225894062951217,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82528203778009,
     "lon": -115.80227909796382,
     "w": 19.71628431789577,
     "d": 33.552535065449774,
     "h": 5.040707365034438,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82772234844918,
     "lon": -115.80721999108982,
     "w": 34.359323856420815,
     "d": 19.452686946839094,
     "h": 5.003443856460184,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82349381640517,
     "lon": -115.80702695327211,
     "w": 30.678315952420235,
     "d": 22.422550085000694,
     "h": 5.000000029278592,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82719980433037,
     "lon": -115.80875125842181,
     "w": 24.591322562657297,
     "d": 26.604921041056514,
     "h": 6.304422413767371,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82897406939101,
     "lon": -115.79654342595809,
     "w": 25.520258547738194,
     "d": 31.770784330554307,
     "h": 5.164792477914576,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82743667271027,
     "lon": -115.79332259072201,
     "w": 29.76769578550011,
     "d": 27.821746915578842,
     "h": 5.884274613395415,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.827523149737324,
     "lon": -115.8040236332901,
     "w": 19.489707056432962,
     "d": 23.357975817285478,
     "h": 13.997142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.821779924805,
     "lon": -115.7955213368339,
     "w": 29.294714148156345,
     "d": 34.40784169919789,
     "h": 5.001543029910897,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36115559077406,
     "lon": -133.7362215767866,
     "w": 26.350858947262168,
     "d": 21.148579792119563,
     "h": 5.321188088006367,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35928756554713,
     "lon": -133.71001993242325,
     "w": 28.171479885466397,
     "d": 15.823149282485247,
     "h": 11.335360046810786,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36553404685118,
     "lon": -133.72610680470763,
     "w": 33.91540562361479,
     "d": 28.01777709554881,
     "h": 5.090278135846701,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35808852970835,
     "lon": -133.7136212614955,
     "w": 18.264928369782865,
     "d": 18.888515388593078,
     "h": 13.481428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35937179196927,
     "lon": -133.71094881184345,
     "w": 23.14575050212443,
     "d": 24.060838480480015,
     "h": 5.084680202405137,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36045767957016,
     "lon": -133.7255911684232,
     "w": 16.621755906380713,
     "d": 27.36003602296114,
     "h": 13.481428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35873599808703,
     "lon": -133.7103940301637,
     "w": 21.135729532688856,
     "d": 15.519005044363439,
     "h": 9.980861561938768,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36002871338857,
     "lon": -133.73414039077775,
     "w": 18.432996454648674,
     "d": 14.73588883318007,
     "h": 5.005625951002407,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.3621462555867,
     "lon": -133.72960772684186,
     "w": 17.527916191145778,
     "d": 28.01182618085295,
     "h": 6.297103482183095,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.3615154933446,
     "lon": -133.7364924226062,
     "w": 16.755251181311905,
     "d": 30.382073160260916,
     "h": 13.481428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36576262868248,
     "lon": -133.72657936945234,
     "w": 35.711749225854874,
     "d": 24.347927707247436,
     "h": 6.1226411371409935,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36130182159519,
     "lon": -133.71576499148307,
     "w": 29.9871060019359,
     "d": 28.567390812560916,
     "h": 13.481428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.3574706564645,
     "lon": -133.73145751322454,
     "w": 26.713127689436078,
     "d": 16.924464073963463,
     "h": 13.481428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36186853998724,
     "lon": -133.7256054257488,
     "w": 20.650053516961634,
     "d": 16.033155843615532,
     "h": 5.016113942396673,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36061398763033,
     "lon": -133.72511486575692,
     "w": 17.28377403691411,
     "d": 34.87003981228918,
     "h": 5.037808339994494,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36135213775974,
     "lon": -133.71928882955442,
     "w": 34.480266998521984,
     "d": 16.53952786512673,
     "h": 13.481428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36348289186047,
     "lon": -133.7351669322367,
     "w": 22.577572321519256,
     "d": 29.886666626669466,
     "h": 7.80006487216332,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35962315331476,
     "lon": -133.71309845871903,
     "w": 30.450855334289372,
     "d": 34.67801967635751,
     "h": 5.130584524261272,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35972798244885,
     "lon": -133.7324172496163,
     "w": 24.211244769394398,
     "d": 27.453353787772357,
     "h": 5.000052982886237,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36109858023562,
     "lon": -133.72003252753598,
     "w": 29.36375908460468,
     "d": 14.368636241182685,
     "h": 11.224167892640907,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36208067359648,
     "lon": -133.7165599798493,
     "w": 30.6981362644583,
     "d": 34.91721073258668,
     "h": 6.798797477351393,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35732884519771,
     "lon": -133.7132535594469,
     "w": 22.326229059137404,
     "d": 14.120258294045925,
     "h": 5.357509655760156,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36477113418384,
     "lon": -133.72056797382476,
     "w": 31.46653252467513,
     "d": 20.267472027800977,
     "h": 5.0943846521725185,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35977562253628,
     "lon": -133.70852636571848,
     "w": 14.008860069327056,
     "d": 17.574290106073022,
     "h": 6.623376911171029,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36305348708225,
     "lon": -133.70977691515643,
     "w": 20.177844000980258,
     "d": 32.313636102713645,
     "h": 8.209893265181606,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35918371259635,
     "lon": -133.73188116643624,
     "w": 18.320433762855828,
     "d": 30.32424719259143,
     "h": 9.364171026951922,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36529825152367,
     "lon": -133.7297005670227,
     "w": 18.095143780112267,
     "d": 33.820940407924354,
     "h": 5.067584898987431,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36256889993832,
     "lon": -133.73014196830525,
     "w": 17.27935569640249,
     "d": 34.75786599330604,
     "h": 12.807453646917,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36031177271859,
     "lon": -133.72813975295853,
     "w": 18.068954022601247,
     "d": 21.144676906056702,
     "h": 5.129060923202138,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35761204255444,
     "lon": -133.71472657387676,
     "w": 20.662253052927554,
     "d": 17.953473806381226,
     "h": 13.481428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.35855656897644,
     "lon": -133.73087124838477,
     "w": 24.554831717163324,
     "d": 28.299383050762117,
     "h": 6.463116666261482,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36223072885538,
     "lon": -133.71014267519422,
     "w": 25.717330659739673,
     "d": 21.728763507679105,
     "h": 5.0047473361813095,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36537782581568,
     "lon": -133.7166328077267,
     "w": 35.20621078275144,
     "d": 23.449724660255015,
     "h": 5.0134284574319885,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.36039637416148,
     "lon": -133.72330450422825,
     "w": 14.093364213593304,
     "d": 31.037773836404085,
     "h": 6.217855429097487,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.28384159606372,
     "lon": -126.82481214039485,
     "w": 25.246113799512386,
     "d": 24.766918341629207,
     "h": 5.442248117693281,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.28273802923319,
     "lon": -126.83239501581893,
     "w": 34.40474086906761,
     "d": 31.29078227840364,
     "h": 9.961428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.28491264968036,
     "lon": -126.83494837673278,
     "w": 17.26275289990008,
     "d": 19.707822372205555,
     "h": 5.003361724137895,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.27971568075603,
     "lon": -126.83175524483504,
     "w": 32.778738596476614,
     "d": 19.08197382837534,
     "h": 5.631033833920667,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.28288781371573,
     "lon": -126.83475133756879,
     "w": 22.546695601195097,
     "d": 16.29335619416088,
     "h": 9.961428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.2840948818526,
     "lon": -126.83032077574616,
     "w": 35.563266965560615,
     "d": 22.501155162230134,
     "h": 7.789300570371912,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.27879456747813,
     "lon": -126.83239780599499,
     "w": 23.84117761068046,
     "d": 34.13868992868811,
     "h": 8.903927989328398,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.2844834987482,
     "lon": -126.82543731244284,
     "w": 35.36157326120883,
     "d": 30.928440000861883,
     "h": 9.961428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.85963702576936,
     "lon": -121.35825871516947,
     "w": 31.662300884723663,
     "d": 34.0696765659377,
     "h": 5.370714832090893,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86224784600643,
     "lon": -121.36293298299653,
     "w": 34.95494908746332,
     "d": 16.21473769657314,
     "h": 5.361270620898346,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86334889242964,
     "lon": -121.3494070845989,
     "w": 35.41226147301495,
     "d": 25.398280736990273,
     "h": 5.449661650584584,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86280320038734,
     "lon": -121.35109875648077,
     "w": 24.725253866054118,
     "d": 31.686033323407173,
     "h": 7.752068879485488,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86257605343477,
     "lon": -121.35580589425939,
     "w": 32.606407929211855,
     "d": 18.574289224110544,
     "h": 5.01169121780015,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86258659825922,
     "lon": -121.35807640209573,
     "w": 21.146102885715663,
     "d": 18.725853802636266,
     "h": 10.201298592101553,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86174741857034,
     "lon": -121.35368091091406,
     "w": 30.913837319239974,
     "d": 19.231369615532458,
     "h": 9.322167100712296,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86251957645944,
     "lon": -121.34777735565005,
     "w": 24.024848808534443,
     "d": 25.03797084465623,
     "h": 6.261493420431224,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86407472486599,
     "lon": -121.36024490888745,
     "w": 20.621392108500004,
     "d": 14.852574761025608,
     "h": 5.032498013209873,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.861816074233246,
     "lon": -121.36162508681018,
     "w": 21.6970167895779,
     "d": 26.320297738537192,
     "h": 5.234601098987856,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86169150449628,
     "lon": -121.357042892625,
     "w": 21.82232745923102,
     "d": 28.643671934492886,
     "h": 10.571428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.86268244202866,
     "lon": -121.35011470863658,
     "w": 15.550634616054595,
     "d": 18.241093270480633,
     "h": 9.331942972108788,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.189456934859,
     "lon": -123.42694752417663,
     "w": 33.353574719280005,
     "d": 33.97220685984939,
     "h": 5.004963081947718,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.1871468949041,
     "lon": -123.4182906429447,
     "w": 17.3399305222556,
     "d": 16.549992302432656,
     "h": 5.017024277835176,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.1889856215307,
     "lon": -123.42390308734502,
     "w": 25.509433133527637,
     "d": 22.155994006432593,
     "h": 5.030945990064873,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.18595266144864,
     "lon": -123.42565467371136,
     "w": 25.98615258652717,
     "d": 16.12903879210353,
     "h": 5.3923003985624955,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.18732903595803,
     "lon": -123.42842441197264,
     "w": 22.094678059220314,
     "d": 33.71675581019372,
     "h": 5.000010620714457,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.192030377803,
     "lon": -123.42631990894053,
     "w": 24.207794866524637,
     "d": 19.04280328564346,
     "h": 6.24733077779211,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.19131987598261,
     "lon": -123.4285481332515,
     "w": 15.69648021645844,
     "d": 35.702914726920426,
     "h": 5.059273232187236,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 65.18989837925412,
     "lon": -123.42429783489698,
     "w": 24.623296678997576,
     "d": 21.431823164224625,
     "h": 5.071105716415904,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.25259573018677,
     "lon": -128.6393807066847,
     "w": 17.402186755090952,
     "d": 20.58007327374071,
     "h": 5.198495844055096,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.25558283894907,
     "lon": -128.62595935044513,
     "w": 27.176312680356205,
     "d": 17.660010175779462,
     "h": 5.171289028306748,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.25363511694722,
     "lon": -128.6286759500502,
     "w": 30.818921169266105,
     "d": 28.738498465158045,
     "h": 9.724285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.25467597523378,
     "lon": -128.63293346077856,
     "w": 16.09693265426904,
     "d": 29.72432603314519,
     "h": 9.724285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.2553407269598,
     "lon": -128.62788265599497,
     "w": 16.4111153408885,
     "d": 22.12395829986781,
     "h": 5.000000041817168,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.25278275715833,
     "lon": -128.6307624182952,
     "w": 30.381761162541807,
     "d": 18.813933109864593,
     "h": 5.002505638520519,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.25378974378746,
     "lon": -128.62708432745947,
     "w": 16.11349324323237,
     "d": 20.111539204604924,
     "h": 8.104792422168696,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.25335827799519,
     "lon": -128.63514656598892,
     "w": 16.201548465527594,
     "d": 18.316183514893055,
     "h": 5.506762732703698,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.4412472315005,
     "lon": -133.7552615100113,
     "w": 20.149682085961103,
     "d": 19.76160459127277,
     "h": 9.252857142857144,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.44227692899128,
     "lon": -133.75887481720724,
     "w": 17.97709536831826,
     "d": 15.758216077461839,
     "h": 5.000579796943799,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.43982001885526,
     "lon": -133.7575776340816,
     "w": 20.240532932803035,
     "d": 16.272835933603346,
     "h": 9.252857142857144,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.44156433649273,
     "lon": -133.75547647805638,
     "w": 28.352435898967087,
     "d": 27.395587023347616,
     "h": 6.955824325622636,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.4419733860988,
     "lon": -133.76460495600458,
     "w": 22.17138907313347,
     "d": 31.029329019598663,
     "h": 7.941419025671497,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.44369816869217,
     "lon": -133.7605338557123,
     "w": 25.188832974992692,
     "d": 29.66326637379825,
     "h": 5.177570297538193,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.44373303901908,
     "lon": -133.76362922516157,
     "w": 14.253946678712964,
     "d": 25.37699928600341,
     "h": 6.347742987160498,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.44164090023372,
     "lon": -133.75354744117735,
     "w": 17.25390346441418,
     "d": 24.73948834836483,
     "h": 5.953808766396949,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82452685863105,
     "lon": -116.05145602620999,
     "w": 24.816008526831865,
     "d": 35.40908139105886,
     "h": 8.789679611853666,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82672351840756,
     "lon": -116.05589231389114,
     "w": 24.737220297567546,
     "d": 23.289350302889943,
     "h": 5.023052416902984,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.825352483968125,
     "lon": -116.05620644598976,
     "w": 19.731337821111083,
     "d": 21.841289431788027,
     "h": 9.106802015538493,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.828973052670364,
     "lon": -116.05439327456902,
     "w": 19.337020535953343,
     "d": 26.302710983902216,
     "h": 9.92206001191172,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82775071382421,
     "lon": -116.05937168306745,
     "w": 16.411975391209126,
     "d": 20.76423546206206,
     "h": 7.23791168062528,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82764217005539,
     "lon": -116.06542637941058,
     "w": 26.682179554365575,
     "d": 22.06984513066709,
     "h": 11.494285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82549420300183,
     "lon": -116.05948342804226,
     "w": 33.87678980268538,
     "d": 22.92398521769792,
     "h": 6.133717860192803,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82632357626013,
     "lon": -116.06633799467643,
     "w": 34.52939274255186,
     "d": 31.998467706143856,
     "h": 9.771261633806613,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.829749183158015,
     "lon": -116.05736139287673,
     "w": 29.732686158269644,
     "d": 20.451161204837263,
     "h": 5.580304199101468,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.826234506052316,
     "lon": -116.06365257929255,
     "w": 30.757537382654846,
     "d": 18.41714728809893,
     "h": 5.0000935854411575,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.826851119470646,
     "lon": -116.05452690078599,
     "w": 20.408805621787906,
     "d": 31.88478455785662,
     "h": 10.548974043347615,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.828758818751695,
     "lon": -116.0621118452709,
     "w": 14.919468608684838,
     "d": 28.982784401625395,
     "h": 5.217343844949361,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.826974014267186,
     "lon": -116.05717786155009,
     "w": 17.019203945994377,
     "d": 22.169078323058784,
     "h": 6.798847232242465,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.830847535081595,
     "lon": -116.05527708464554,
     "w": 31.256034604273736,
     "d": 16.063736824318767,
     "h": 5.08782466287746,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.831142319943886,
     "lon": -116.05445726181499,
     "w": 26.045903535559773,
     "d": 31.289736074395478,
     "h": 6.788530655158564,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.822969716431494,
     "lon": -116.06092888659164,
     "w": 34.87787744496018,
     "d": 17.75533014535904,
     "h": 5.097542241872753,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.823794982979734,
     "lon": -116.05457898218955,
     "w": 35.881869826465845,
     "d": 14.610691017471254,
     "h": 11.494285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82397053145619,
     "lon": -116.05555639380503,
     "w": 21.52761724125594,
     "d": 32.25089810974896,
     "h": 5.894710968294165,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.82288488658228,
     "lon": -116.05812813524007,
     "w": 31.40236901305616,
     "d": 23.023201988078654,
     "h": 7.189196619335354,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.11177509302291,
     "lon": -117.3490651550664,
     "w": 34.1982984887436,
     "d": 27.38915352895856,
     "h": 5.337197699012846,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.11716659111109,
     "lon": -117.34474096259811,
     "w": 19.39332040399313,
     "d": 30.976104001514614,
     "h": 9.394285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.11241306762706,
     "lon": -117.35245845606977,
     "w": 22.153508781455457,
     "d": 18.577596789225936,
     "h": 5.3424427870528834,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.11286119254295,
     "lon": -117.35202765650914,
     "w": 14.1066629383713,
     "d": 34.56935225892812,
     "h": 7.817723029832557,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.11181625855677,
     "lon": -117.35105383343127,
     "w": 32.82036129478365,
     "d": 31.201825238764286,
     "h": 7.052000939763202,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.11711778680413,
     "lon": -117.34886861453468,
     "w": 20.685411643236876,
     "d": 15.412519766949117,
     "h": 5.4580695077746935,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.11566220083682,
     "lon": -117.34354129468117,
     "w": 35.85856369417161,
     "d": 24.322012985125184,
     "h": 5.000000140347513,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.11269119965937,
     "lon": -117.3444758745735,
     "w": 30.9549860637635,
     "d": 22.125689976848662,
     "h": 5.33003697664636,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.19204513021569,
     "lon": -114.18054395979709,
     "w": 32.69707737583667,
     "d": 15.180486883968115,
     "h": 7.875012691366644,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.19157012808942,
     "lon": -114.18107964023285,
     "w": 29.36254894733429,
     "d": 31.44221709948033,
     "h": 9.155714285714286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.19120887157595,
     "lon": -114.18669583287364,
     "w": 19.22440219577402,
     "d": 35.048230750486255,
     "h": 5.680691524976338,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.19158043155873,
     "lon": -114.17456069413235,
     "w": 26.912499712780118,
     "d": 30.111108002252877,
     "h": 5.006809141358487,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.19091240671584,
     "lon": -114.17397665073514,
     "w": 21.36930309329182,
     "d": 22.473306074738503,
     "h": 9.155714285714286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.18879272768959,
     "lon": -114.17404200789628,
     "w": 30.04392348602414,
     "d": 22.441310844384134,
     "h": 6.894917322216744,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.1883562649174,
     "lon": -114.1795250809829,
     "w": 16.265826265327632,
     "d": 30.31058377213776,
     "h": 5.975244756913094,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.18976105811412,
     "lon": -114.18169521755522,
     "w": 35.77470273338258,
     "d": 31.630976856686175,
     "h": 5.6182462286234705,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.1391151506538,
     "lon": -117.26916938616345,
     "w": 18.80973379779607,
     "d": 30.25983775034547,
     "h": 5.057743177720907,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.14068645174086,
     "lon": -117.26317677750994,
     "w": 16.347154773771763,
     "d": 17.231792922131717,
     "h": 5.000000184997243,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.13774195317499,
     "lon": -117.26892113457109,
     "w": 15.933016910217702,
     "d": 23.26815732382238,
     "h": 5.000941111830098,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.14061239825881,
     "lon": -117.26725009935213,
     "w": 18.30146470107138,
     "d": 29.46176386345178,
     "h": 8.046035122730283,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.136983932744315,
     "lon": -117.27177357207309,
     "w": 32.09892921987921,
     "d": 32.312791757285595,
     "h": 9.775714285714285,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.13848373996423,
     "lon": -117.26968771977259,
     "w": 14.625839497894049,
     "d": 34.849354594014585,
     "h": 5.771975286553819,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.14157907348475,
     "lon": -117.26617883094572,
     "w": 30.602012681774795,
     "d": 32.02194646932185,
     "h": 5.025065943211691,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.13903827682959,
     "lon": -117.27703118766297,
     "w": 24.636215372011065,
     "d": 18.117683538235724,
     "h": 6.7481413639954075,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.21807223593339,
     "lon": -134.99973667947236,
     "w": 35.495870110578835,
     "d": 29.563706677407026,
     "h": 9.765714285714285,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.22171641859786,
     "lon": -135.00532398195685,
     "w": 28.773506596684456,
     "d": 31.549489977769554,
     "h": 6.192015349422621,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.21978056749968,
     "lon": -135.00124088504612,
     "w": 23.61596944089979,
     "d": 31.487170515581965,
     "h": 6.192679699418326,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.21865397144806,
     "lon": -135.0076849794754,
     "w": 14.822790386155248,
     "d": 34.56187922973186,
     "h": 5.032660557627524,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.22080787682151,
     "lon": -135.00819757708854,
     "w": 16.465546132065356,
     "d": 15.98502990603447,
     "h": 6.281484396217833,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.21959677285386,
     "lon": -135.00748246647186,
     "w": 26.406478587538004,
     "d": 24.114380813203752,
     "h": 5.014431678225377,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.215990299285,
     "lon": -135.00824554323611,
     "w": 28.939701373688877,
     "d": 33.6132437158376,
     "h": 8.721769800557976,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.21772676426474,
     "lon": -135.01280130831915,
     "w": 24.232433220371604,
     "d": 30.12463601026684,
     "h": 5.0026079108942785,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.55610450023806,
     "lon": -116.143702930412,
     "w": 29.226074998266995,
     "d": 14.101103980094194,
     "h": 9.107142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.55545802119795,
     "lon": -116.15069779095319,
     "w": 31.738139145076275,
     "d": 28.52306247781962,
     "h": 9.014353211202156,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.55760827335102,
     "lon": -116.14968143169611,
     "w": 24.99000325705856,
     "d": 14.76390222273767,
     "h": 5.312559580738821,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.553422110143856,
     "lon": -116.14418730836529,
     "w": 29.713453391566873,
     "d": 33.191124816425145,
     "h": 5.0246763582607334,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.5568479126014,
     "lon": -116.15003261506902,
     "w": 32.37785286549479,
     "d": 27.440559156239033,
     "h": 5.677104539388834,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.55444856830592,
     "lon": -116.14172932948416,
     "w": 27.457106929272413,
     "d": 14.047371252439916,
     "h": 5.684880402505971,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.55549835330226,
     "lon": -116.1517099211567,
     "w": 15.704253974370658,
     "d": 14.06998729147017,
     "h": 7.587948667168352,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.55251903952987,
     "lon": -116.14394428779144,
     "w": 27.276040909811854,
     "d": 27.221177839674056,
     "h": 8.255605675657835,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.240661323714335,
     "lon": -123.47900679628727,
     "w": 24.17723597306758,
     "d": 30.24261223897338,
     "h": 5.002761233944185,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.23830190615538,
     "lon": -123.46918478381772,
     "w": 16.921815663576126,
     "d": 17.836172836832702,
     "h": 5.000129329821393,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.23823742091344,
     "lon": -123.47312112206073,
     "w": 34.9098012810573,
     "d": 33.56738473288715,
     "h": 5.2226241685118,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.2394611711673,
     "lon": -123.47512780246743,
     "w": 29.124736981466413,
     "d": 35.66359516698867,
     "h": 5.03050741701503,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.238632596483995,
     "lon": -123.47173449966995,
     "w": 32.01725353393704,
     "d": 15.72977165877819,
     "h": 8.023561052535733,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.23600054266958,
     "lon": -123.47646129262412,
     "w": 14.984000463038683,
     "d": 26.05037211533636,
     "h": 8.496294631732926,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.239111910583816,
     "lon": -123.47611806831564,
     "w": 21.05662782024592,
     "d": 19.93262061662972,
     "h": 7.7689327944825255,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.24033805265688,
     "lon": -123.47769203038837,
     "w": 28.851060962304473,
     "d": 14.3274826714769,
     "h": 8.558917181679416,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.43788143804825,
     "lon": -134.87936889184803,
     "w": 29.677851875312626,
     "d": 25.259448800235987,
     "h": 5.001278229625985,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.43612032685596,
     "lon": -134.87229923731266,
     "w": 32.753590412437916,
     "d": 30.611204172484577,
     "h": 9.924285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.43914570503192,
     "lon": -134.87966156165902,
     "w": 26.375798388384283,
     "d": 20.62861322425306,
     "h": 7.529800894676442,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.43510101186989,
     "lon": -134.88298850184026,
     "w": 16.598793560639024,
     "d": 20.773121153004467,
     "h": 5.4621942810696815,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.43693844067624,
     "lon": -134.8777904770333,
     "w": 20.908169829286635,
     "d": 25.66697558015585,
     "h": 5.055334400025246,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.43270225241459,
     "lon": -134.87678003228953,
     "w": 22.61750739440322,
     "d": 21.62430655863136,
     "h": 9.924285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.43829444102388,
     "lon": -134.87614916742987,
     "w": 25.526188450865448,
     "d": 24.273081252351403,
     "h": 9.30960793600261,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.43634851184501,
     "lon": -134.87221008507768,
     "w": 27.014416290447116,
     "d": 19.284866728819907,
     "h": 6.112391768794544,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.35479063217963,
     "lon": -117.65819734707155,
     "w": 32.90334537345916,
     "d": 19.112528275698423,
     "h": 5.40205853632051,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.35183374272051,
     "lon": -117.64734393757351,
     "w": 24.82487116754055,
     "d": 16.542072805576026,
     "h": 5.385368672096068,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.35013849254193,
     "lon": -117.65374959347542,
     "w": 29.791993907652795,
     "d": 18.042108265683055,
     "h": 9.848571428571429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.355796071827434,
     "lon": -117.6554941273638,
     "w": 15.795207174494863,
     "d": 32.988582474179566,
     "h": 5.44342911986609,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.353322529737675,
     "lon": -117.65733441207351,
     "w": 16.238353521563113,
     "d": 32.744457602500916,
     "h": 5.1772289249654735,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.3563476090807,
     "lon": -117.65476880880603,
     "w": 19.95111069455743,
     "d": 18.126787192188203,
     "h": 9.848571428571429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.35137362077217,
     "lon": -117.65685670218411,
     "w": 35.89352210890502,
     "d": 35.92136340029538,
     "h": 7.731299127157831,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.35501539329857,
     "lon": -117.64780994000155,
     "w": 31.64749269746244,
     "d": 23.676101312972605,
     "h": 5.10393692818539,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.16896974761783,
     "lon": -113.67203597057586,
     "w": 32.821375464089215,
     "d": 20.491525042802095,
     "h": 9.588571428571429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.17254948553987,
     "lon": -113.66989377367932,
     "w": 14.553481720387936,
     "d": 24.277040760032833,
     "h": 8.002782883621105,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.1707485758727,
     "lon": -113.66935994056053,
     "w": 31.473764120601118,
     "d": 26.617478316649795,
     "h": 6.624819323274941,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.170696810084145,
     "lon": -113.66623086870132,
     "w": 17.467556009069085,
     "d": 34.899220158346,
     "h": 7.9405486637817,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.172892848887514,
     "lon": -113.67041165527547,
     "w": 24.429198958911,
     "d": 28.296545423567295,
     "h": 9.171290097737764,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.168016340868284,
     "lon": -113.66967524557388,
     "w": 18.330490600317717,
     "d": 25.779928578995168,
     "h": 5.08929921224949,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.16824695371492,
     "lon": -113.67020329152102,
     "w": 26.323248240165412,
     "d": 18.942080402746797,
     "h": 5.954152247586584,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.17111563786908,
     "lon": -113.67238588904682,
     "w": 15.5577013771981,
     "d": 22.895725303329527,
     "h": 5.991877407812379,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.34869870897944,
     "lon": -123.99859146416567,
     "w": 27.38714997190982,
     "d": 17.10393574461341,
     "h": 8.610339793044574,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.35211734028944,
     "lon": -123.99487259631576,
     "w": 22.09772437810898,
     "d": 27.051528262905777,
     "h": 9.412857142857144,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.35015010976558,
     "lon": -124.0070248983152,
     "w": 23.40567476209253,
     "d": 17.480982227250934,
     "h": 5.081335487434763,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.35072799299334,
     "lon": -123.99507951924987,
     "w": 22.689974891021848,
     "d": 20.909949061460793,
     "h": 5.179896232384145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.34701453414982,
     "lon": -123.99412088842094,
     "w": 15.956055567599833,
     "d": 24.913670256733894,
     "h": 5.477952270494733,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.35019726390699,
     "lon": -123.99128407440779,
     "w": 30.89258711412549,
     "d": 25.928159735165536,
     "h": 5.054295450730364,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.35048307756016,
     "lon": -123.99307327308553,
     "w": 30.746831993572414,
     "d": 18.36102724261582,
     "h": 9.412857142857144,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.3516315882295,
     "lon": -124.00081338935999,
     "w": 27.830041414126754,
     "d": 17.470357657410204,
     "h": 6.0958925828105865,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 71.9876654562054,
     "lon": -125.24062289025373,
     "w": 19.98873804975301,
     "d": 18.21414178982377,
     "h": 8.614744750775039,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 71.98465418133235,
     "lon": -125.24042551328806,
     "w": 19.520442463457584,
     "d": 31.57092624437064,
     "h": 5.028788579981989,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 71.98433508489492,
     "lon": -125.24884042638323,
     "w": 28.249293520115316,
     "d": 17.92709173820913,
     "h": 7.552558773886614,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 71.98576374123766,
     "lon": -125.2494024661433,
     "w": 28.333717787638307,
     "d": 18.186670367605984,
     "h": 9.14857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 71.98496400132385,
     "lon": -125.24916021563811,
     "w": 29.418540352024138,
     "d": 26.10642933100462,
     "h": 5.916103894788652,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 71.98432279565405,
     "lon": -125.24366755348053,
     "w": 18.854662504047155,
     "d": 34.54603662993759,
     "h": 5.686652643018299,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 71.98373562623452,
     "lon": -125.24547095446653,
     "w": 34.4953967211768,
     "d": 30.1417430434376,
     "h": 6.227220204271879,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 71.98516460649981,
     "lon": -125.23239284682127,
     "w": 29.428662283346057,
     "d": 23.629009910859168,
     "h": 6.201420751792137,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44711576132688,
     "lon": -133.0389783231589,
     "w": 23.142382678575814,
     "d": 17.432471852749586,
     "h": 5.895904119375397,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44496399638606,
     "lon": -133.02858985435415,
     "w": 24.20308281481266,
     "d": 30.143408837728202,
     "h": 5.153430180660446,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44761902132215,
     "lon": -133.029746865059,
     "w": 33.601002535782754,
     "d": 29.520053980872035,
     "h": 5.925676629873302,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44505009004071,
     "lon": -133.03570656669459,
     "w": 20.793720306828618,
     "d": 18.851584088988602,
     "h": 10.338571428571429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44394781454116,
     "lon": -133.02776329479195,
     "w": 30.860850394703448,
     "d": 26.219648391008377,
     "h": 5.103314297625242,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44657849300025,
     "lon": -133.02702329465288,
     "w": 22.05336380377412,
     "d": 30.996054685674608,
     "h": 8.490589590211723,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44334176954706,
     "lon": -133.0391499215406,
     "w": 17.18253647815436,
     "d": 33.412073569372296,
     "h": 5.001280976793878,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44248359890915,
     "lon": -133.04122208523907,
     "w": 23.048426350578666,
     "d": 15.123398677445948,
     "h": 10.338571428571429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44638489363733,
     "lon": -133.04219271363448,
     "w": 15.437813167460263,
     "d": 29.754264373332262,
     "h": 10.338571428571429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.44788678640296,
     "lon": -133.04321870309857,
     "w": 24.509758286178112,
     "d": 16.062745879404247,
     "h": 8.416398395671708,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.90385293862666,
     "lon": -125.57159823879577,
     "w": 33.49981090333313,
     "d": 20.44545397721231,
     "h": 5.484654074211951,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.90262704039579,
     "lon": -125.5679344788361,
     "w": 21.96516219712794,
     "d": 19.428501565940678,
     "h": 5.324724949095702,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.90498507915085,
     "lon": -125.56641043058501,
     "w": 34.342075356282294,
     "d": 18.596444196999073,
     "h": 5.024651959378703,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.90186189728884,
     "lon": -125.57023567186515,
     "w": 33.733785312622786,
     "d": 16.036461277864873,
     "h": 5.029174463790671,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.90415918770734,
     "lon": -125.57256749888349,
     "w": 14.83712852280587,
     "d": 30.940733725205064,
     "h": 5.105824032859144,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.90678083895685,
     "lon": -125.56639241199473,
     "w": 15.216471372172236,
     "d": 16.298258149065077,
     "h": 5.00192099663155,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.9065781442585,
     "lon": -125.57153109477107,
     "w": 27.73355765361339,
     "d": 26.848930057138205,
     "h": 8.690709545059033,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.90205847066214,
     "lon": -125.57401681744966,
     "w": 23.701310247182846,
     "d": 18.241115408949554,
     "h": 5.017606287018127,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.73596283666495,
     "lon": -117.76609336387227,
     "w": 23.185167170129716,
     "d": 14.111777139827609,
     "h": 5.4926494223757105,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.73751461898159,
     "lon": -117.76203815818775,
     "w": 33.47002984769642,
     "d": 35.53815796691924,
     "h": 6.158195851339253,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.73286289783323,
     "lon": -117.76734078306417,
     "w": 21.756509975530207,
     "d": 33.992287024855614,
     "h": 9.582857142857144,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.73842394800192,
     "lon": -117.76518593976867,
     "w": 15.588531095534563,
     "d": 23.079068235121667,
     "h": 5.365786089936579,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.7341812382481,
     "lon": -117.76406694024814,
     "w": 25.28614581655711,
     "d": 31.86387005634606,
     "h": 6.713992241778695,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.73828359421469,
     "lon": -117.77124322558588,
     "w": 30.643772995099425,
     "d": 16.411652595736086,
     "h": 6.5189046815707785,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.73856326927834,
     "lon": -117.77318825753495,
     "w": 28.602255602367222,
     "d": 34.59901437535882,
     "h": 8.220418114395496,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.7382208480441,
     "lon": -117.77799517341226,
     "w": 26.09937108308077,
     "d": 23.091916169039905,
     "h": 9.582857142857144,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.04251996690526,
     "lon": -126.09330979020486,
     "w": 35.1047718366608,
     "d": 32.00197177194059,
     "h": 9.157142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.04030270103301,
     "lon": -126.0886204987937,
     "w": 33.13367878831923,
     "d": 25.84352478850633,
     "h": 9.157142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.0380404631744,
     "lon": -126.09356359461665,
     "w": 35.90396656934172,
     "d": 33.239063166081905,
     "h": 5.000197481809637,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.04050756912999,
     "lon": -126.08922037396312,
     "w": 31.046777483075857,
     "d": 16.69706433918327,
     "h": 5.057763970382782,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.0388097850672,
     "lon": -126.08449051739291,
     "w": 20.787469523958862,
     "d": 20.661623248830438,
     "h": 5.483540248842411,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.0387546958325,
     "lon": -126.08612779671803,
     "w": 24.82670725695789,
     "d": 35.20528886560351,
     "h": 6.76902614667952,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.03982162780059,
     "lon": -126.0860472427739,
     "w": 27.025970307178795,
     "d": 18.889260064810514,
     "h": 8.136464535365455,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.0412287473709,
     "lon": -126.08858790773952,
     "w": 31.500426694750786,
     "d": 25.66258010547608,
     "h": 5.012208018175867,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.409501587480406,
     "lon": -114.30507566943375,
     "w": 18.172389856539667,
     "d": 22.775011567398906,
     "h": 6.011822900287536,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.409218750844154,
     "lon": -114.31168726025537,
     "w": 23.711396189406514,
     "d": 33.24512235540897,
     "h": 5.1448993659116535,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.41104165865294,
     "lon": -114.30853408320984,
     "w": 28.81008753273636,
     "d": 28.159137427806854,
     "h": 8.34320070576075,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4125701258019,
     "lon": -114.306290728021,
     "w": 34.813335571438074,
     "d": 30.382827824912965,
     "h": 8.761286515530237,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.411437917119954,
     "lon": -114.31455299427067,
     "w": 23.91270151268691,
     "d": 22.384690629318357,
     "h": 5.010282510061334,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.41062658610311,
     "lon": -114.31440564291285,
     "w": 24.898613085970283,
     "d": 31.72482888493687,
     "h": 9.274285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.412534036813476,
     "lon": -114.31079756870508,
     "w": 18.34150138963014,
     "d": 21.645669627934694,
     "h": 5.396075477981636,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.4140546599635,
     "lon": -114.30674269351177,
     "w": 15.839878998696804,
     "d": 34.017384867183864,
     "h": 6.1441795061257425,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.51791830416932,
     "lon": -120.62867719864957,
     "w": 22.27566313650459,
     "d": 19.617458110675216,
     "h": 9.102857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.51918866623392,
     "lon": -120.63468026006703,
     "w": 23.864963361993432,
     "d": 15.326332320459187,
     "h": 7.025993830183616,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.51929979774976,
     "lon": -120.63023818908324,
     "w": 15.296657838858664,
     "d": 34.72941563278437,
     "h": 7.807019361594831,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.5201806323358,
     "lon": -120.63604853365962,
     "w": 22.65771372243762,
     "d": 15.555738880299032,
     "h": 9.102857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.521518812593484,
     "lon": -120.63032005284366,
     "w": 26.67997685354203,
     "d": 22.13088866509497,
     "h": 5.005009791462922,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.520915841153716,
     "lon": -120.62923314819271,
     "w": 14.731354800984263,
     "d": 30.390202158130705,
     "h": 9.102857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.519851368093484,
     "lon": -120.63293275116139,
     "w": 15.435697299428284,
     "d": 19.124567832797766,
     "h": 5.110845038339617,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.521475523433566,
     "lon": -120.63263656528652,
     "w": 30.10610842704773,
     "d": 26.870266306214035,
     "h": 9.102857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.93057769273384,
     "lon": -117.43714767922998,
     "w": 28.033923036418855,
     "d": 19.845023376867175,
     "h": 9.051428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.929837145493444,
     "lon": -117.43539558867272,
     "w": 23.38921825774014,
     "d": 24.048710164614022,
     "h": 5.35057817867152,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.93138754613456,
     "lon": -117.44063135264076,
     "w": 25.80191753897816,
     "d": 34.49540711939335,
     "h": 5.0368783196167985,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.929127425468344,
     "lon": -117.43510938451041,
     "w": 35.4531800635159,
     "d": 17.81999214645475,
     "h": 8.784318463243123,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.9276166236399,
     "lon": -117.43757641614404,
     "w": 16.936776320450008,
     "d": 24.77171546407044,
     "h": 7.522576646419969,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.92722695186696,
     "lon": -117.44066163299223,
     "w": 26.286884611472487,
     "d": 24.315918267704546,
     "h": 7.640031214601712,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.92865945332693,
     "lon": -117.44453447157923,
     "w": 33.19076781440526,
     "d": 30.451664213091135,
     "h": 6.085934870455851,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.931869472258334,
     "lon": -117.4361145655028,
     "w": 21.50453642755747,
     "d": 18.467630977742374,
     "h": 5.702901726501124,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.83042283613169,
     "lon": -115.74427867734312,
     "w": 15.806002869270742,
     "d": 26.75413223169744,
     "h": 9.357142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.8323453193074,
     "lon": -115.74600971680928,
     "w": 34.688617968931794,
     "d": 30.697297696955502,
     "h": 8.16095510385119,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.827598931076764,
     "lon": -115.75295897487223,
     "w": 34.45087426248938,
     "d": 32.23528724163771,
     "h": 9.357142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82972107561771,
     "lon": -115.75500438388175,
     "w": 17.465824987739325,
     "d": 20.472409217618406,
     "h": 5.498984422705845,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82699332251988,
     "lon": -115.74722647434649,
     "w": 23.992738890461624,
     "d": 34.928913274779916,
     "h": 7.7537425005484675,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.82832680876057,
     "lon": -115.74604427762469,
     "w": 19.21880511753261,
     "d": 29.881379374302924,
     "h": 6.986570650029128,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.831343017867816,
     "lon": -115.75288110238735,
     "w": 26.179596540518105,
     "d": 14.411115568131208,
     "h": 9.357142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.8330506899379,
     "lon": -115.74837434874065,
     "w": 14.871687963604927,
     "d": 32.72116864006966,
     "h": 6.5268919144771225,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.39899597635329,
     "lon": -110.73344286426592,
     "w": 31.948050401173532,
     "d": 33.72348493151367,
     "h": 9.432857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.40029626970319,
     "lon": -110.72792504340356,
     "w": 20.50380122847855,
     "d": 34.07593555469066,
     "h": 9.432857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.399352535741116,
     "lon": -110.72347530486886,
     "w": 16.375615716911852,
     "d": 33.87395986914635,
     "h": 8.074744222388986,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.39724778944971,
     "lon": -110.73197026634806,
     "w": 34.893623653799295,
     "d": 27.260251141153276,
     "h": 9.415058824523673,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.40049500103433,
     "lon": -110.72479271534166,
     "w": 29.50247424375266,
     "d": 23.201030986383557,
     "h": 5.377724635232326,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.39848807336703,
     "lon": -110.73235930830843,
     "w": 32.72393180988729,
     "d": 28.55119271669537,
     "h": 9.432857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.39784889538191,
     "lon": -110.734795172357,
     "w": 21.611053411848843,
     "d": 16.484588462859392,
     "h": 9.360043186486541,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.3993646012915,
     "lon": -110.72422628156514,
     "w": 16.33925401419401,
     "d": 30.590664754621685,
     "h": 6.304788048478292,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.04002859056208,
     "lon": -123.36772004169936,
     "w": 32.32134035136551,
     "d": 16.565619623288512,
     "h": 5.583287775852919,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.040378833603306,
     "lon": -123.37403777584547,
     "w": 27.888150909915566,
     "d": 33.952575703151524,
     "h": 6.195768623074906,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.04034746529379,
     "lon": -123.37259565543057,
     "w": 24.285622187890112,
     "d": 32.647119887173176,
     "h": 5.005383436658463,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.04054130970276,
     "lon": -123.36415396684296,
     "w": 18.65549848601222,
     "d": 32.38903091754764,
     "h": 5.079913205415579,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.039497967482994,
     "lon": -123.36548454675209,
     "w": 29.598375263623893,
     "d": 32.63998662866652,
     "h": 6.36308623749791,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.03689949377762,
     "lon": -123.37060490108145,
     "w": 15.643855569884181,
     "d": 15.945483111776412,
     "h": 5.486326160949662,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.03959447344214,
     "lon": -123.36936758694702,
     "w": 29.525307190604508,
     "d": 16.140321727842093,
     "h": 6.049117855911093,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.03973132332311,
     "lon": -123.36488845591094,
     "w": 35.24815407395363,
     "d": 32.71681298594922,
     "h": 5.025571848085606,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.44166755523046,
     "lon": -121.22018451186119,
     "w": 31.050086892209947,
     "d": 22.12847484461963,
     "h": 5.668528069959777,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.43894942948868,
     "lon": -121.21695503113443,
     "w": 22.434356527402997,
     "d": 23.75459393579513,
     "h": 9.125714285714286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.437375852062246,
     "lon": -121.21990063803942,
     "w": 20.28807903919369,
     "d": 25.5153156965971,
     "h": 5.021040783147142,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.439332426902695,
     "lon": -121.21967832379026,
     "w": 21.430381674319506,
     "d": 31.78032600041479,
     "h": 5.06711981253786,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.44052024874684,
     "lon": -121.2163004059677,
     "w": 28.27343053650111,
     "d": 29.47762987203896,
     "h": 5.302879187629362,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.441426572122474,
     "lon": -121.21781913074479,
     "w": 16.81650516949594,
     "d": 26.160205454565585,
     "h": 7.080242189065126,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.439543019465546,
     "lon": -121.21850798694683,
     "w": 16.23913796711713,
     "d": 24.372188959270716,
     "h": 9.125714285714286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 60.43792934713009,
     "lon": -121.21651973421201,
     "w": 26.312598653137684,
     "d": 19.304027701728046,
     "h": 5.091080388602974,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.22072048407605,
     "lon": -123.46839238332588,
     "w": 26.529256149195135,
     "d": 23.146952023729682,
     "h": 5.177906250150157,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.21848685335813,
     "lon": -123.470452966267,
     "w": 16.750976735726,
     "d": 24.514102374203503,
     "h": 5.004933047010695,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.21781054862345,
     "lon": -123.4740302580531,
     "w": 34.958189212717116,
     "d": 15.828011713922024,
     "h": 5.115989018417874,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.21866336443878,
     "lon": -123.46944432704497,
     "w": 20.946277674287558,
     "d": 31.579590796492994,
     "h": 5.8825954264871525,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.22020784463711,
     "lon": -123.47552172241201,
     "w": 28.01403685193509,
     "d": 26.102304527536035,
     "h": 5.000767595252217,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.21810879976217,
     "lon": -123.46445480168789,
     "w": 31.677709771320224,
     "d": 21.33745721820742,
     "h": 5.767398156519366,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.22098275205099,
     "lon": -123.46578698426431,
     "w": 29.041249659843743,
     "d": 35.48876101896167,
     "h": 7.097944044003779,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.220422414637824,
     "lon": -123.46649019192868,
     "w": 16.034151777625084,
     "d": 25.25325647275895,
     "h": 9.164285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    }
   ],
   "lines": [],
   "labels": [
    {
     "lat": 62.46,
     "lon": -114.38,
     "text": "NWT Legislative Assembly",
     "sub": "4570 48 Street, Yellowknife",
     "priority": 90,
     "lift": 58
    },
    {
     "lat": 62.457,
     "lon": -114.383,
     "text": "Prince of Wales Northern Heritage Centre",
     "sub": "4750 48 Street, Yellowknife",
     "priority": 90,
     "lift": 55
    },
    {
     "lat": 62.5,
     "lon": -114.35,
     "text": "Giant Mine headframe",
     "sub": "Yellowknife",
     "priority": 90,
     "lift": 75
    },
    {
     "lat": 68.358,
     "lon": -133.722,
     "text": "Our Lady of Victory (Igloo Church) Inuvik",
     "sub": "Mackenzie Road, Inuvik",
     "priority": 90,
     "lift": 58
    },
    {
     "lat": 69.4,
     "lon": -133.08,
     "text": "Pingo (Ibyuk, near Tuktoyaktuk)",
     "sub": "Pingo Canadian Landmark",
     "priority": 90,
     "lift": 89
    },
    {
     "lat": 62.454,
     "lon": -114.3718,
     "text": "Yellowknife",
     "sub": "20,188 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 97.84
    },
    {
     "lat": 60.005,
     "lon": -111.88,
     "text": "Fort Smith",
     "sub": "1,937 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 71.76714285714286
    },
    {
     "lat": 60.824,
     "lon": -115.799,
     "text": "Hay River",
     "sub": "3,498 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 73.99714285714286
    },
    {
     "lat": 68.361,
     "lon": -133.723,
     "text": "Inuvik",
     "sub": "3,137 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 73.48142857142857
    },
    {
     "lat": 65.282,
     "lon": -126.831,
     "text": "Norman Wells",
     "sub": "673 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.96142857142857
    },
    {
     "lat": 61.862,
     "lon": -121.355,
     "text": "Fort Simpson",
     "sub": "1,100 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.57142857142857
    },
    {
     "lat": 65.189,
     "lon": -123.423,
     "text": "Délı̨nę",
     "sub": "573 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.81857142857143
    },
    {
     "lat": 66.255,
     "lon": -128.633,
     "text": "Fort Good Hope",
     "sub": "507 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.72428571428571
    },
    {
     "lat": 67.441,
     "lon": -133.759,
     "text": "Tsiigehtchic",
     "sub": "177 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.25285714285714
    },
    {
     "lat": 62.827,
     "lon": -116.058,
     "text": "Behchokǫ̀",
     "sub": "1,746 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 71.49428571428571
    },
    {
     "lat": 64.115,
     "lon": -117.35,
     "text": "Gamèti",
     "sub": "276 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.39428571428572
    },
    {
     "lat": 64.19,
     "lon": -114.18,
     "text": "Wekweètì",
     "sub": "109 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.15571428571428
    },
    {
     "lat": 63.14,
     "lon": -117.27,
     "text": "Whatì",
     "sub": "543 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.77571428571429
    },
    {
     "lat": 68.219,
     "lon": -135.008,
     "text": "Aklavik",
     "sub": "536 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.76571428571428
    },
    {
     "lat": 60.555,
     "lon": -116.147,
     "text": "Enterprise",
     "sub": "75 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.10714285714286
    },
    {
     "lat": 60.239,
     "lon": -123.475,
     "text": "Fort Liard",
     "sub": "468 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.66857142857143
    },
    {
     "lat": 67.436,
     "lon": -134.88,
     "text": "Fort McPherson",
     "sub": "647 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.92428571428572
    },
    {
     "lat": 61.353,
     "lon": -117.654,
     "text": "Fort Providence",
     "sub": "594 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.84857142857143
    },
    {
     "lat": 61.171,
     "lon": -113.672,
     "text": "Fort Resolution",
     "sub": "412 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.58857142857143
    },
    {
     "lat": 69.35,
     "lon": -123.998,
     "text": "Paulatuk",
     "sub": "289 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.41285714285715
    },
    {
     "lat": 71.985,
     "lon": -125.242,
     "text": "Sachs Harbour",
     "sub": "104 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.14857142857143
    },
    {
     "lat": 69.445,
     "lon": -133.037,
     "text": "Tuktoyaktuk",
     "sub": "937 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.33857142857143
    },
    {
     "lat": 64.905,
     "lon": -125.572,
     "text": "Tulita",
     "sub": "396 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.56571428571428
    },
    {
     "lat": 70.736,
     "lon": -117.771,
     "text": "Ulukhaktok",
     "sub": "408 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.58285714285714
    },
    {
     "lat": 67.04,
     "lon": -126.091,
     "text": "Colville Lake",
     "sub": "110 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.15714285714286
    },
    {
     "lat": 62.411,
     "lon": -114.308,
     "text": "Dettah",
     "sub": "192 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.27428571428571
    },
    {
     "lat": 61.52,
     "lon": -120.63,
     "text": "Jean Marie River",
     "sub": "72 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.10285714285715
    },
    {
     "lat": 60.93,
     "lon": -117.44,
     "text": "Kakisa",
     "sub": "36 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.05142857142857
    },
    {
     "lat": 60.83,
     "lon": -115.75,
     "text": "K'atl'odeeche",
     "sub": "250 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.35714285714286
    },
    {
     "lat": 62.4,
     "lon": -110.73,
     "text": "Łutselk'e",
     "sub": "303 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.43285714285715
    },
    {
     "lat": 61.04,
     "lon": -123.37,
     "text": "Nahanni Butte",
     "sub": "81 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.11571428571429
    },
    {
     "lat": 60.44,
     "lon": -121.22,
     "text": "Sambaa K'e",
     "sub": "88 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.12571428571428
    },
    {
     "lat": 63.22,
     "lon": -123.47,
     "text": "Wrigley",
     "sub": "115 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.16428571428571
    }
   ],
   "movers": []
  },
  {
   "id": "nature",
   "color": "#2f7d4f",
   "markers": [
    {
     "lat": 61.6,
     "lon": -125.5,
     "w": 90000,
     "d": 90000,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 59.9,
     "lon": -112.5,
     "w": 90000,
     "d": 90000,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 68.8,
     "lon": -122.0,
     "w": 90000,
     "d": 90000,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 73.2,
     "lon": -119.5,
     "w": 87243.48685390103,
     "d": 87243.48685390103,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 62.7,
     "lon": -109.5,
     "w": 90000,
     "d": 90000,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 62.4,
     "lon": -128.3,
     "w": 55262.36250853309,
     "d": 55262.36250853309,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 62.6,
     "lon": -113.4,
     "w": 4104.261099984527,
     "d": 4104.261099984527,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 62.48,
     "lon": -114.42,
     "w": 5963.353124245879,
     "d": 5963.353124245879,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 60.7,
     "lon": -116.0,
     "w": 9000,
     "d": 9000,
     "h": 5,
     "lift": 2,
     "color": "#7fae4c",
     "wrap": "farm-rows"
    },
    {
     "lat": 62.0,
     "lon": -128.0,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#9aa5ad",
     "wrap": "forest-canopy"
    },
    {
     "lat": 61.0,
     "lon": -124.0,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#3d6b52",
     "wrap": "forest-canopy"
    },
    {
     "lat": 62.0,
     "lon": -116.0,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#4a7d4f",
     "wrap": "forest-canopy"
    },
    {
     "lat": 66.5,
     "lon": -112.0,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#8a8f5f",
     "wrap": "forest-canopy"
    },
    {
     "lat": 62.47958,
     "lon": -114.42032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.479699999999994,
     "lon": -114.42032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47982,
     "lon": -114.42032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47994,
     "lon": -114.42032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480059999999995,
     "lon": -114.42032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.48018,
     "lon": -114.42032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.4803,
     "lon": -114.42032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480419999999995,
     "lon": -114.42032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47958,
     "lon": -114.42016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.479699999999994,
     "lon": -114.42016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47982,
     "lon": -114.42016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47994,
     "lon": -114.42016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480059999999995,
     "lon": -114.42016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.48018,
     "lon": -114.42016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.4803,
     "lon": -114.42016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480419999999995,
     "lon": -114.42016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47958,
     "lon": -114.42,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.479699999999994,
     "lon": -114.42,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47982,
     "lon": -114.42,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47994,
     "lon": -114.42,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480059999999995,
     "lon": -114.42,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.48018,
     "lon": -114.42,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.4803,
     "lon": -114.42,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480419999999995,
     "lon": -114.42,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47958,
     "lon": -114.41984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.479699999999994,
     "lon": -114.41984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47982,
     "lon": -114.41984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47994,
     "lon": -114.41984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480059999999995,
     "lon": -114.41984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.48018,
     "lon": -114.41984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.4803,
     "lon": -114.41984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480419999999995,
     "lon": -114.41984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47958,
     "lon": -114.41968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.479699999999994,
     "lon": -114.41968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47982,
     "lon": -114.41968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.47994,
     "lon": -114.41968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480059999999995,
     "lon": -114.41968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.48018,
     "lon": -114.41968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.4803,
     "lon": -114.41968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.480419999999995,
     "lon": -114.41968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59958,
     "lon": -113.40032000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.5997,
     "lon": -113.40032000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59982,
     "lon": -113.40032000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.599940000000004,
     "lon": -113.40032000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60006,
     "lon": -113.40032000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60018,
     "lon": -113.40032000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.600300000000004,
     "lon": -113.40032000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60042,
     "lon": -113.40032000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59958,
     "lon": -113.40016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.5997,
     "lon": -113.40016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59982,
     "lon": -113.40016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.599940000000004,
     "lon": -113.40016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60006,
     "lon": -113.40016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60018,
     "lon": -113.40016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.600300000000004,
     "lon": -113.40016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60042,
     "lon": -113.40016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59958,
     "lon": -113.4,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.5997,
     "lon": -113.4,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59982,
     "lon": -113.4,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.599940000000004,
     "lon": -113.4,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60006,
     "lon": -113.4,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60018,
     "lon": -113.4,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.600300000000004,
     "lon": -113.4,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60042,
     "lon": -113.4,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59958,
     "lon": -113.39984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.5997,
     "lon": -113.39984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59982,
     "lon": -113.39984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.599940000000004,
     "lon": -113.39984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60006,
     "lon": -113.39984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60018,
     "lon": -113.39984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.600300000000004,
     "lon": -113.39984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60042,
     "lon": -113.39984000000001,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59958,
     "lon": -113.39968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.5997,
     "lon": -113.39968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.59982,
     "lon": -113.39968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.599940000000004,
     "lon": -113.39968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60006,
     "lon": -113.39968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60018,
     "lon": -113.39968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.600300000000004,
     "lon": -113.39968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 62.60042,
     "lon": -113.39968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81958,
     "lon": -115.75032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8197,
     "lon": -115.75032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81982,
     "lon": -115.75032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81994,
     "lon": -115.75032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82006,
     "lon": -115.75032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82018,
     "lon": -115.75032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8203,
     "lon": -115.75032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82042,
     "lon": -115.75032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81958,
     "lon": -115.75016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8197,
     "lon": -115.75016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81982,
     "lon": -115.75016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81994,
     "lon": -115.75016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82006,
     "lon": -115.75016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82018,
     "lon": -115.75016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8203,
     "lon": -115.75016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82042,
     "lon": -115.75016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81958,
     "lon": -115.75,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8197,
     "lon": -115.75,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81982,
     "lon": -115.75,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81994,
     "lon": -115.75,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82006,
     "lon": -115.75,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82018,
     "lon": -115.75,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8203,
     "lon": -115.75,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82042,
     "lon": -115.75,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81958,
     "lon": -115.74984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8197,
     "lon": -115.74984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81982,
     "lon": -115.74984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81994,
     "lon": -115.74984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82006,
     "lon": -115.74984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82018,
     "lon": -115.74984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8203,
     "lon": -115.74984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82042,
     "lon": -115.74984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81958,
     "lon": -115.74968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8197,
     "lon": -115.74968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81982,
     "lon": -115.74968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.81994,
     "lon": -115.74968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82006,
     "lon": -115.74968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82018,
     "lon": -115.74968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.8203,
     "lon": -115.74968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 60.82042,
     "lon": -115.74968,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85958,
     "lon": -121.35032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8597,
     "lon": -121.35032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85982,
     "lon": -121.35032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85994,
     "lon": -121.35032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86006,
     "lon": -121.35032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86018,
     "lon": -121.35032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8603,
     "lon": -121.35032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86042,
     "lon": -121.35032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85958,
     "lon": -121.35015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8597,
     "lon": -121.35015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85982,
     "lon": -121.35015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85994,
     "lon": -121.35015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86006,
     "lon": -121.35015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86018,
     "lon": -121.35015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8603,
     "lon": -121.35015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86042,
     "lon": -121.35015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85958,
     "lon": -121.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8597,
     "lon": -121.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85982,
     "lon": -121.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85994,
     "lon": -121.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86006,
     "lon": -121.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86018,
     "lon": -121.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8603,
     "lon": -121.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86042,
     "lon": -121.35,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85958,
     "lon": -121.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8597,
     "lon": -121.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85982,
     "lon": -121.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85994,
     "lon": -121.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86006,
     "lon": -121.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86018,
     "lon": -121.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8603,
     "lon": -121.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86042,
     "lon": -121.34984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85958,
     "lon": -121.34967999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8597,
     "lon": -121.34967999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85982,
     "lon": -121.34967999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.85994,
     "lon": -121.34967999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86006,
     "lon": -121.34967999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86018,
     "lon": -121.34967999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.8603,
     "lon": -121.34967999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 61.86042,
     "lon": -121.34967999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29957999999999,
     "lon": -133.65032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.2997,
     "lon": -133.65032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29982,
     "lon": -133.65032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29993999999999,
     "lon": -133.65032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30006,
     "lon": -133.65032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30018,
     "lon": -133.65032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.3003,
     "lon": -133.65032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30042,
     "lon": -133.65032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29957999999999,
     "lon": -133.65016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.2997,
     "lon": -133.65016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29982,
     "lon": -133.65016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29993999999999,
     "lon": -133.65016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30006,
     "lon": -133.65016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30018,
     "lon": -133.65016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.3003,
     "lon": -133.65016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30042,
     "lon": -133.65016,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29957999999999,
     "lon": -133.65,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.2997,
     "lon": -133.65,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29982,
     "lon": -133.65,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29993999999999,
     "lon": -133.65,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30006,
     "lon": -133.65,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30018,
     "lon": -133.65,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.3003,
     "lon": -133.65,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30042,
     "lon": -133.65,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29957999999999,
     "lon": -133.64984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.2997,
     "lon": -133.64984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29982,
     "lon": -133.64984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29993999999999,
     "lon": -133.64984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30006,
     "lon": -133.64984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30018,
     "lon": -133.64984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.3003,
     "lon": -133.64984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30042,
     "lon": -133.64984,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29957999999999,
     "lon": -133.64968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.2997,
     "lon": -133.64968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29982,
     "lon": -133.64968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.29993999999999,
     "lon": -133.64968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30006,
     "lon": -133.64968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30018,
     "lon": -133.64968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.3003,
     "lon": -133.64968000000002,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 68.30042,
     "lon": -133.64968000000002,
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
     "lat": 61.6,
     "lon": -125.5,
     "text": "Nahanni National Park Reserve",
     "sub": "3,000,000 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 59.9,
     "lon": -112.5,
     "text": "Wood Buffalo National Park (NWT part)",
     "sub": "4,478,000 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 68.8,
     "lon": -122.0,
     "text": "Tuktut Nogait National Park",
     "sub": "1,818,100 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 73.2,
     "lon": -119.5,
     "text": "Aulavik National Park (Banks Island)",
     "sub": "1,220,000 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 62.7,
     "lon": -109.5,
     "text": "Thaidene Nëné National Park Reserve",
     "sub": "1,430,500 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 62.4,
     "lon": -128.3,
     "text": "Nááts'ihch'oh National Park Reserve",
     "sub": "489,500 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 62.6,
     "lon": -113.4,
     "text": "Hidden Lake Territorial Park",
     "sub": "2,700 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 62.48,
     "lon": -114.42,
     "text": "Fred Henne Territorial Park",
     "sub": "5,700 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 60.7,
     "lon": -116.0,
     "text": "Hay River / Enterprise farms (modelled, small northern agriculture)",
     "sub": "vegetables, hay",
     "priority": 70,
     "lift": 200
    },
    {
     "lat": 62.0,
     "lon": -128.0,
     "text": "Alpine / Mackenzie Mountains",
     "sub": "rock, alpine tundra",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 61.0,
     "lon": -124.0,
     "text": "Subalpine",
     "sub": "spruce, fir",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 62.0,
     "lon": -116.0,
     "text": "Boreal Forest",
     "sub": "spruce, pine, birch, muskeg",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 66.5,
     "lon": -112.0,
     "text": "Arctic Tundra / Barrenlands",
     "sub": "treeless tundra, eskers, shield lakes",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 62.48,
     "lon": -114.42,
     "text": "Fred Henne Campground",
     "sub": "60–100 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 62.6,
     "lon": -113.4,
     "text": "Hidden Lake Campground",
     "sub": "20–40 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 60.82,
     "lon": -115.75,
     "text": "Hay River Territorial Park",
     "sub": "40–70 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 61.86,
     "lon": -121.35,
     "text": "Fort Simpson Territorial Park",
     "sub": "20–40 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 68.3,
     "lon": -133.65,
     "text": "Gwich’in Territorial Park (Inuvik)",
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
     "lat": 62.463,
     "lon": -114.44,
     "w": 46,
     "d": 2286,
     "h": 1.2,
     "heading": 5.934119456780721,
     "color": "#3a4048",
     "wrap": "runway"
    },
    {
     "lat": 62.463,
     "lon": -114.44,
     "w": 220,
     "d": 80,
     "h": 22,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 68.304,
     "lon": -133.482,
     "w": 46,
     "d": 1829,
     "h": 1.2,
     "heading": 1.0471975511965976,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 68.304,
     "lon": -133.482,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 60.839,
     "lon": -115.782,
     "w": 46,
     "d": 1829,
     "h": 1.2,
     "heading": 2.443460952792061,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 60.839,
     "lon": -115.782,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 60.02,
     "lon": -111.961,
     "w": 46,
     "d": 1829,
     "h": 1.2,
     "heading": 5.235987755982989,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 60.02,
     "lon": -111.961,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 65.281,
     "lon": -126.798,
     "w": 46,
     "d": 1829,
     "h": 1.2,
     "heading": 1.5707963267948966,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 65.281,
     "lon": -126.798,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 61.76,
     "lon": -121.237,
     "w": 46,
     "d": 1829,
     "h": 1.2,
     "heading": 2.443460952792061,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 61.76,
     "lon": -121.237,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 69.433,
     "lon": -133.026,
     "w": 30,
     "d": 1524,
     "h": 1.2,
     "heading": 1.7453292519943295,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 69.433,
     "lon": -133.026,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 66.243,
     "lon": -128.65,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.2217304763960306,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 66.243,
     "lon": -128.65,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 65.211,
     "lon": -123.437,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.2217304763960306,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 65.211,
     "lon": -123.437,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 64.116,
     "lon": -117.308,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 0.5235987755982988,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 64.116,
     "lon": -117.308,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 63.131,
     "lon": -117.246,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 0.5235987755982988,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 63.131,
     "lon": -117.246,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 67.817,
     "lon": -115.144,
     "w": 46,
     "d": 1676,
     "h": 1.2,
     "heading": 2.0943951023931953,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 67.817,
     "lon": -115.144,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 70.763,
     "lon": -117.806,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.0471975511965976,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 70.763,
     "lon": -117.806,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 71.993,
     "lon": -125.242,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.3962634015954636,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 71.993,
     "lon": -125.242,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 69.36,
     "lon": -123.997,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.5707963267948966,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 69.36,
     "lon": -123.997,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 68.223,
     "lon": -135.0,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 0.6981317007977318,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 68.223,
     "lon": -135.0,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 64.191,
     "lon": -114.098,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.5707963267948966,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 64.191,
     "lon": -114.098,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 62.418,
     "lon": -110.682,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.2689280275926285,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 62.418,
     "lon": -110.682,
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
       62.45335152115021,
       -114.43240407281986
      ],
      [
       62.47264847884979,
       -114.44759592718013
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       68.29989247215235,
       -133.50124478072888
      ],
      [
       68.30810752784765,
       -133.46275521927112
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       60.84529309776529,
       -115.79283708461942
      ],
      [
       60.832706902234705,
       -115.77116291538057
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       60.01589247215236,
       -111.9467624972904
      ],
      [
       60.02410752784765,
       -111.9752375027096
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       65.281,
       -126.81764533235263
      ],
      [
       65.281,
       -126.77835466764738
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       61.76629309776529,
       -121.24816000929145
      ],
      [
       61.753706902234704,
       -121.22583999070854
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       69.43418864455069,
       -133.045188986776
      ],
      [
       69.43181135544933,
       -133.00681101322402
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       66.24112736904996,
       -128.66277126107803
      ],
      [
       66.24487263095003,
       -128.63722873892198
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       65.20912736904997,
       -123.44927112745864
      ],
      [
       65.21287263095003,
       -123.42472887254135
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       64.11125833198341,
       -117.31427098785365
      ],
      [
       64.12074166801659,
       -117.30172901214637
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       63.126258331983415,
       -117.2520572859348
      ],
      [
       63.135741668016585,
       -117.2399427140652
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       67.82076392382321,
       -115.16126666670552
      ],
      [
       67.81323607617678,
       -115.1267333332945
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       70.76026239669422,
       -117.82039152421262
      ],
      [
       70.7657376033058,
       -117.79160847578737
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       71.99204924034954,
       -125.25944240402717
      ],
      [
       71.99395075965045,
       -125.22455759597284
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       69.36,
       -124.01253271890481
      ],
      [
       69.36,
       -123.98146728109519
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       68.21880574840027,
       -135.0094863654226
      ],
      [
       68.22719425159973,
       -134.9905136345774
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       64.191,
       -114.11057591238209
      ],
      [
       64.191,
       -114.08542408761791
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       62.42151939497039,
       -110.69105851434323
      ],
      [
       62.41448060502961,
       -110.67294148565678
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       62.463,
       -114.44
      ],
      [
       57.885999999999996,
       -114.00999999999999
      ],
      [
       53.309,
       -113.58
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
       62.463,
       -114.44
      ],
      [
       61.650999999999996,
       -115.11099999999999
      ],
      [
       60.839,
       -115.782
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
       62.463,
       -114.44
      ],
      [
       61.2415,
       -113.2005
      ],
      [
       60.02,
       -111.961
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
       62.463,
       -114.44
      ],
      [
       62.1115,
       -117.8385
      ],
      [
       61.76,
       -121.237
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
       62.463,
       -114.44
      ],
      [
       63.872,
       -120.619
      ],
      [
       65.281,
       -126.798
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
       65.281,
       -126.798
      ],
      [
       66.7925,
       -130.14
      ],
      [
       68.304,
       -133.482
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
       68.304,
       -133.482
      ],
      [
       68.86850000000001,
       -133.25400000000002
      ],
      [
       69.433,
       -133.026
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
       68.304,
       -133.482
      ],
      [
       68.832,
       -128.7395
      ],
      [
       69.36,
       -123.997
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
       68.304,
       -133.482
      ],
      [
       70.1485,
       -129.362
      ],
      [
       71.993,
       -125.242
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
       68.304,
       -133.482
      ],
      [
       69.5335,
       -125.644
      ],
      [
       70.763,
       -117.806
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
       62.463,
       -114.44
      ],
      [
       63.289500000000004,
       -115.874
      ],
      [
       64.116,
       -117.308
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
       62.463,
       -114.44
      ],
      [
       62.797,
       -115.84299999999999
      ],
      [
       63.131,
       -117.246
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
       62.463,
       -114.44
      ],
      [
       62.4405,
       -112.561
      ],
      [
       62.418,
       -110.682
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
       64.5065,
       -134.2745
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
    }
   ],
   "labels": [
    {
     "lat": 62.463,
     "lon": -114.44,
     "text": "YZF · Yellowknife",
     "sub": "runway 2,286 m",
     "priority": 94,
     "lift": 140
    },
    {
     "lat": 68.304,
     "lon": -133.482,
     "text": "YEV · Inuvik Mike Zubko",
     "sub": "runway 1,829 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 60.839,
     "lon": -115.782,
     "text": "YHY · Hay River Merlyn Carter",
     "sub": "runway 1,829 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 60.02,
     "lon": -111.961,
     "text": "YSM · Fort Smith",
     "sub": "runway 1,829 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 65.281,
     "lon": -126.798,
     "text": "YVQ · Norman Wells",
     "sub": "runway 1,829 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 61.76,
     "lon": -121.237,
     "text": "YFS · Fort Simpson",
     "sub": "runway 1,829 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 69.433,
     "lon": -133.026,
     "text": "YUB · Tuktoyaktuk",
     "sub": "runway 1,524 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 66.243,
     "lon": -128.65,
     "text": "YGH · Fort Good Hope",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 65.211,
     "lon": -123.437,
     "text": "YWJ · Délı̨nę",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 64.116,
     "lon": -117.308,
     "text": "YRA · Gamèti",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 63.131,
     "lon": -117.246,
     "text": "YLE · Whatì",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 67.817,
     "lon": -115.144,
     "text": "YCO · Kugluktuk (external Nunavut)",
     "sub": "runway 1,676 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 70.763,
     "lon": -117.806,
     "text": "YHI · Ulukhaktok",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 71.993,
     "lon": -125.242,
     "text": "YSY · Sachs Harbour",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 69.36,
     "lon": -123.997,
     "text": "YPC · Paulatuk",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 68.223,
     "lon": -135.0,
     "text": "YKD · Aklavik",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 64.191,
     "lon": -114.098,
     "text": "YFJ · Wekweètì",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 62.418,
     "lon": -110.682,
     "text": "YLK · Łutselk'e",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    }
   ],
   "movers": [
    {
     "points": [
      [
       62.463,
       -114.44
      ],
      [
       57.885999999999996,
       -114.00999999999999
      ],
      [
       53.309,
       -113.58
      ]
     ],
     "speedKmh": 780,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 10600,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YZF → YEG · 737-400",
     "sub": "780 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.463,
       -114.44
      ],
      [
       61.650999999999996,
       -115.11099999999999
      ],
      [
       60.839,
       -115.782
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YZF → YHY · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.463,
       -114.44
      ],
      [
       61.2415,
       -113.2005
      ],
      [
       60.02,
       -111.961
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YZF → YSM · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.463,
       -114.44
      ],
      [
       62.1115,
       -117.8385
      ],
      [
       61.76,
       -121.237
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YZF → YFS · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.463,
       -114.44
      ],
      [
       63.872,
       -120.619
      ],
      [
       65.281,
       -126.798
      ]
     ],
     "speedKmh": 780,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 10600,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YZF → YVQ · 737-400",
     "sub": "780 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       65.281,
       -126.798
      ],
      [
       66.7925,
       -130.14
      ],
      [
       68.304,
       -133.482
      ]
     ],
     "speedKmh": 780,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 10600,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YVQ → YEV · 737-400",
     "sub": "780 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       68.304,
       -133.482
      ],
      [
       68.86850000000001,
       -133.25400000000002
      ],
      [
       69.433,
       -133.026
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YEV → YUB · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       68.304,
       -133.482
      ],
      [
       68.832,
       -128.7395
      ],
      [
       69.36,
       -123.997
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YEV → YPC · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       68.304,
       -133.482
      ],
      [
       70.1485,
       -129.362
      ],
      [
       71.993,
       -125.242
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YEV → YSY · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       68.304,
       -133.482
      ],
      [
       69.5335,
       -125.644
      ],
      [
       70.763,
       -117.806
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YEV → YHI · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.463,
       -114.44
      ],
      [
       63.289500000000004,
       -115.874
      ],
      [
       64.116,
       -117.308
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YZF → YRA · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.463,
       -114.44
      ],
      [
       62.797,
       -115.84299999999999
      ],
      [
       63.131,
       -117.246
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YZF → YLE · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.463,
       -114.44
      ],
      [
       62.4405,
       -112.561
      ],
      [
       62.418,
       -110.682
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YZF → YLK · Twin Otter",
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
       64.5065,
       -134.2745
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
     "label": "YXY → YEV · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    }
   ]
  },
  {
   "id": "life",
   "color": "#e8b88a",
   "markers": [
    {
     "lat": 62.454,
     "lon": -114.3718,
     "w": 260,
     "d": 260,
     "h": 28,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.005,
     "lon": -111.88,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.824,
     "lon": -115.799,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 68.361,
     "lon": -133.723,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 65.282,
     "lon": -126.831,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 61.862,
     "lon": -121.355,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 65.189,
     "lon": -123.423,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 66.255,
     "lon": -128.633,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 67.441,
     "lon": -133.759,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.827,
     "lon": -116.058,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 64.115,
     "lon": -117.35,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 64.19,
     "lon": -114.18,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 63.14,
     "lon": -117.27,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 68.219,
     "lon": -135.008,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.555,
     "lon": -116.147,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.239,
     "lon": -123.475,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 67.436,
     "lon": -134.88,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 61.353,
     "lon": -117.654,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 61.171,
     "lon": -113.672,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 69.35,
     "lon": -123.998,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 71.985,
     "lon": -125.242,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 69.445,
     "lon": -133.037,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 64.905,
     "lon": -125.572,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 70.736,
     "lon": -117.771,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 67.04,
     "lon": -126.091,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.411,
     "lon": -114.308,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 61.52,
     "lon": -120.63,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.93,
     "lon": -117.44,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.83,
     "lon": -115.75,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.4,
     "lon": -110.73,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 61.04,
     "lon": -123.37,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 60.44,
     "lon": -121.22,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 63.22,
     "lon": -123.47,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 65.5,
     "lon": -112.0,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 60.5,
     "lon": -114.5,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 69.5,
     "lon": -133.0,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 71.0,
     "lon": -125.0,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 60.0,
     "lon": -113.0,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 69.45,
     "lon": -133.04,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 62.45,
     "lon": -114.37,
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
     "lat": 65.5,
     "lon": -112.0,
     "text": "Barren-ground caribou (Bathurst herd)",
     "sub": "barrenlands migration · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 60.5,
     "lon": -114.5,
     "text": "Wood bison",
     "sub": "Wood Buffalo / Mackenzie herd · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 69.5,
     "lon": -133.0,
     "text": "Polar bear",
     "sub": "Beaufort coast · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 71.0,
     "lon": -125.0,
     "text": "Musk ox",
     "sub": "Banks Island · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 60.0,
     "lon": -113.0,
     "text": "Whooping crane",
     "sub": "Wood Buffalo nesting · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 69.45,
     "lon": -133.04,
     "text": "Beluga whale",
     "sub": "Mackenzie estuary · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 62.45,
     "lon": -114.37,
     "text": "Gyrfalcon",
     "sub": "territorial bird · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 62.45,
     "lon": -114.37,
     "text": "Yellowknife",
     "sub": "Jan -25.6°C · Jul 17.0°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    },
    {
     "lat": 68.36,
     "lon": -133.72,
     "text": "Inuvik",
     "sub": "Jan -27.0°C · Jul 14.1°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    },
    {
     "lat": 60.01,
     "lon": -111.88,
     "text": "Fort Smith",
     "sub": "Jan -22.0°C · Jul 17.7°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    }
   ],
   "movers": [
    {
     "points": [
      [
       60.82,
       -115.8
      ],
      [
       68.36,
       -133.72
      ]
     ],
     "speedKmh": 12,
     "w": 28,
     "d": 130,
     "h": 18,
     "lift": 10,
     "color": "#ffffff",
     "wrap": "vessel-hull",
     "label": "Mackenzie River barge (modelled, seasonal)",
     "sub": "6 kn · modelled, not live",
     "maxAlt": 1200000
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
     "speedKmh": 14,
     "w": 28,
     "d": 130,
     "h": 18,
     "lift": 10,
     "color": "#ffffff",
     "wrap": "vessel-hull",
     "label": "Great Slave Lake barge (modelled)",
     "sub": "7 kn · modelled, not live",
     "maxAlt": 1200000
    },
    {
     "points": [
      [
       61.35,
       -117.65
      ],
      [
       62.45,
       -114.37
      ]
     ],
     "speedKmh": 90,
     "w": 2,
     "d": 5,
     "h": 1.8,
     "lift": 2,
     "color": "#f5c542",
     "wrap": "people-cloth",
     "label": "Yellowknife Highway traffic (modelled 90 km/h)",
     "sub": "modelled traffic, not live",
     "maxAlt": 400000
    },
    {
     "points": [
      [
       68.36,
       -133.72
      ],
      [
       69.45,
       -133.04
      ]
     ],
     "speedKmh": 70,
     "w": 2,
     "d": 5,
     "h": 1.8,
     "lift": 2,
     "color": "#f5c542",
     "wrap": "people-cloth",
     "label": "Inuvik-Tuktoyaktuk Highway traffic (modelled gravel 70 km/h)",
     "sub": "modelled traffic, not live",
     "maxAlt": 400000
    },
    {
     "points": [
      [
       62.45,
       -114.37
      ],
      [
       63.5,
       -112.5
      ],
      [
       64.7,
       -110.6
      ]
     ],
     "speedKmh": 30,
     "w": 2,
     "d": 5,
     "h": 1.8,
     "lift": 2,
     "color": "#f5c542",
     "wrap": "people-cloth",
     "label": "Winter road to diamond mines (modelled seasonal, 30 km/h)",
     "sub": "modelled traffic, not live",
     "maxAlt": 400000
    }
   ]
  }
 ]
}));
