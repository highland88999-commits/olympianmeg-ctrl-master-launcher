// lib/northwest-territories/true-size.js — Northwest Territories Layer 0+1 REM register + true-size terrain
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
   "labelPriority": 90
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
   "labelPriority": 80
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
   "labelPriority": 80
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
   "labelPriority": 80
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
   "labelPriority": 70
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
   "labelPriority": 80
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
   "labelPriority": 70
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
   "labelPriority": 70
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
   "labelPriority": 60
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
   "labelPriority": 80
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
   "labelPriority": 60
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
   "labelPriority": 60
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
   "labelPriority": 70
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
   "labelPriority": 70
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
   "labelPriority": 60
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
   "labelPriority": 70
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
   "labelPriority": 70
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
   "labelPriority": 70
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
   "labelPriority": 70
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
   "labelPriority": 60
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
   "labelPriority": 60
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
   "labelPriority": 70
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
   "labelPriority": 70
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
   "labelPriority": 70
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
   "labelPriority": 60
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
   "labelPriority": 60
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
   "labelPriority": 60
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
   "labelPriority": 60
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
   "labelPriority": 60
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
   "labelPriority": 70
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
   "labelPriority": 60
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
   "labelPriority": 60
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
   "labelPriority": 60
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
  "Layer 1 terrain: 1 unit = 1 metre, scale-to-fit zoom whole NWT to one street. Mackenzie Mountains west (Nirvana 2,773 m, Keele 2,972 m border), Canadian Shield barrenlands east, boreal south, tundra north, Banks/Victoria islands. Interpolated relief, simplified coast/border polygons, not a DEM/survey."
 ],
 "layerTitle": "1 unit = 1 metre · Northwest Territories Layer 0+1 REM register + true-size terrain",
 "layerHeading": "Layer 0+1 REM register + true-size terrain — true-size, scale-to-fit zoom, REM register.",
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
 ]
});
