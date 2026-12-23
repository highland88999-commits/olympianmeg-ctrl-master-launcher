// lib/nunavut/true-size.js — Nunavut REM connected + texture wraps final
// (Merlin, Dec 23 2026: true-size layer-by-layer, same as BC;
// REM verbatim + official patches, 1 unit = 1 metre,
// scale-to-fit zoom, wraps every layer, REM connected final.
// Honest modelled vs surveyed in infoLines; evidence in
// ~/workspace/territories-true-size/.)
import { makeTerritory } from '../provinces/territory-engine.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const NUNAVUT_TRUE_SIZE = withPopulationTraffic(makeTerritory({
 "name": "Nunavut",
 "slug": "nunavut",
 "accent": "#f472b6",
 "bounds": {
  "latMin": 51.0,
  "latMax": 84.0,
  "lonMin": -121.0,
  "lonMax": -60.0
 },
 "spawnPlace": "Iqaluit",
 "fitAltM": 3400000,
 "baseElev": {
  "latSouth": 56,
  "elevSouth": 120,
  "latNorth": 80,
  "elevNorth": 250
 },
 "registerMeta": {
  "province": "Nunavut",
  "remCount": 25,
  "patchCount": 0,
  "total": 25,
  "officialTotal": 25,
  "sources": [
   "REM nunavut.html verbatim 25 (complete)",
   "Government of Nunavut 25 communities (1 city + 24 hamlets)",
   "Qulliq Energy diesel plants; Nunavut airports/sealift"
  ],
  "typeDisagreements": [
   "Cape Dorset (Kinngait): REM old+new name; official Kinngait since 2020",
   "Hall Beach (Sanirajak): REM old+new name; official Sanirajak",
   "Resolute: REM name; community Resolute Bay / Qausuittuq"
  ]
 },
 "register": [
  {
   "name": "Iqaluit",
   "type": "City",
   "lat": 63.749,
   "lon": -68.52,
   "pop": 7429,
   "elevM": 34,
   "source": "rem",
   "corporate": "City of Iqaluit",
   "remOriginal": true,
   "labelPriority": 90,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Arctic Bay",
   "type": "Hamlet",
   "lat": 73.036,
   "lon": -85.153,
   "pop": 994,
   "elevM": 20,
   "source": "rem",
   "corporate": "Hamlet of Arctic Bay (Ikpiarjuk)",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Arviat",
   "type": "Hamlet",
   "lat": 61.108,
   "lon": -94.057,
   "pop": 2864,
   "elevM": 10,
   "source": "rem",
   "corporate": "Hamlet of Arviat",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Baker Lake",
   "type": "Hamlet",
   "lat": 64.319,
   "lon": -96.018,
   "pop": 2061,
   "elevM": 18,
   "source": "rem",
   "corporate": "Hamlet of Baker Lake (Qamani’tuaq)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Cambridge Bay",
   "type": "Hamlet",
   "lat": 69.117,
   "lon": -105.053,
   "pop": 1760,
   "elevM": 27,
   "source": "rem",
   "corporate": "Hamlet of Cambridge Bay (Iqaluktuuttiaq)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Cape Dorset (Kinngait)",
   "type": "Hamlet",
   "lat": 64.231,
   "lon": -76.538,
   "pop": 996,
   "elevM": 20,
   "source": "rem",
   "corporate": "Hamlet of Kinngait",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Chesterfield Inlet",
   "type": "Hamlet",
   "lat": 63.341,
   "lon": -90.704,
   "pop": 397,
   "elevM": 15,
   "source": "rem",
   "corporate": "Hamlet of Chesterfield Inlet (Igluligaarjuk)",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Clyde River",
   "type": "Hamlet",
   "lat": 70.467,
   "lon": -68.583,
   "pop": 1181,
   "elevM": 25,
   "source": "rem",
   "corporate": "Hamlet of Clyde River (Kangiqtugaapik)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Coral Harbour",
   "type": "Hamlet",
   "lat": 64.137,
   "lon": -83.164,
   "pop": 1035,
   "elevM": 15,
   "source": "rem",
   "corporate": "Hamlet of Coral Harbour (Salliq)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Gjoa Haven",
   "type": "Hamlet",
   "lat": 68.635,
   "lon": -95.849,
   "pop": 1324,
   "elevM": 15,
   "source": "rem",
   "corporate": "Hamlet of Gjoa Haven (Uqsuqtuuq)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Grise Fiord",
   "type": "Hamlet",
   "lat": 76.42,
   "lon": -82.895,
   "pop": 144,
   "elevM": 10,
   "source": "rem",
   "corporate": "Hamlet of Grise Fiord (Aujuittuq) — Canada northernmost civilian community",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Hall Beach (Sanirajak)",
   "type": "Hamlet",
   "lat": 68.776,
   "lon": -81.243,
   "pop": 807,
   "elevM": 15,
   "source": "rem",
   "corporate": "Hamlet of Sanirajak",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Igloolik",
   "type": "Hamlet",
   "lat": 69.376,
   "lon": -81.799,
   "pop": 2049,
   "elevM": 20,
   "source": "rem",
   "corporate": "Hamlet of Igloolik (Iglulik)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Kugaaruk",
   "type": "Hamlet",
   "lat": 68.534,
   "lon": -89.825,
   "pop": 1033,
   "elevM": 15,
   "source": "rem",
   "corporate": "Hamlet of Kugaaruk",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Kugluktuk",
   "type": "Hamlet",
   "lat": 67.825,
   "lon": -115.095,
   "pop": 1438,
   "elevM": 20,
   "source": "rem",
   "corporate": "Hamlet of Kugluktuk (Qurluqtuq)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Naujaat",
   "type": "Hamlet",
   "lat": 66.521,
   "lon": -86.242,
   "pop": 1289,
   "elevM": 15,
   "source": "rem",
   "corporate": "Hamlet of Naujaat",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Pangnirtung",
   "type": "Hamlet",
   "lat": 66.147,
   "lon": -65.713,
   "pop": 1504,
   "elevM": 20,
   "source": "rem",
   "corporate": "Hamlet of Pangnirtung (Pangniqtuuq)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Pond Inlet",
   "type": "Hamlet",
   "lat": 72.7,
   "lon": -77.959,
   "pop": 1555,
   "elevM": 55,
   "source": "rem",
   "corporate": "Hamlet of Pond Inlet (Mittimatalik)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Qikiqtarjuaq",
   "type": "Hamlet",
   "lat": 67.557,
   "lon": -64.031,
   "pop": 593,
   "elevM": 15,
   "source": "rem",
   "corporate": "Hamlet of Qikiqtarjuaq",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Rankin Inlet",
   "type": "Hamlet",
   "lat": 62.809,
   "lon": -92.085,
   "pop": 2975,
   "elevM": 30,
   "source": "rem",
   "corporate": "Hamlet of Rankin Inlet (Kangiqliniq)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Resolute",
   "type": "Hamlet",
   "lat": 74.697,
   "lon": -94.829,
   "pop": 183,
   "elevM": 20,
   "source": "rem",
   "corporate": "Hamlet of Resolute Bay (Qausuittuq)",
   "remOriginal": true,
   "labelPriority": 60,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Sanikiluaq",
   "type": "Hamlet",
   "lat": 56.542,
   "lon": -79.225,
   "pop": 1010,
   "elevM": 10,
   "source": "rem",
   "corporate": "Hamlet of Sanikiluaq (Belcher Islands)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Taloyoak",
   "type": "Hamlet",
   "lat": 69.536,
   "lon": -93.532,
   "pop": 1029,
   "elevM": 20,
   "source": "rem",
   "corporate": "Hamlet of Taloyoak (Talurjuaq)",
   "remOriginal": true,
   "labelPriority": 80,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Whale Cove",
   "type": "Hamlet",
   "lat": 62.171,
   "lon": -92.58,
   "pop": 470,
   "elevM": 15,
   "source": "rem",
   "corporate": "Hamlet of Whale Cove (Tikirarjuaq)",
   "remOriginal": true,
   "labelPriority": 70,
   "placement": {
    "inside": true,
    "correctionM": 0
   }
  },
  {
   "name": "Kimmirut",
   "type": "Hamlet",
   "lat": 62.846,
   "lon": -69.868,
   "pop": 426,
   "elevM": 20,
   "source": "rem",
   "corporate": "Hamlet of Kimmirut",
   "remOriginal": true,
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
    -102.0
   ],
   [
    64.0,
    -102.0
   ],
   [
    67.0,
    -105.0
   ],
   [
    68.5,
    -110.0
   ],
   [
    68.0,
    -115.0
   ],
   [
    67.7,
    -115.3
   ],
   [
    67.5,
    -110.0
   ],
   [
    68.3,
    -105.0
   ],
   [
    68.6,
    -96.0
   ],
   [
    68.6,
    -93.5
   ],
   [
    69.8,
    -93.2
   ],
   [
    69.7,
    -90.5
   ],
   [
    68.7,
    -89.6
   ],
   [
    67.5,
    -87.0
   ],
   [
    66.5,
    -86.2
   ],
   [
    65.5,
    -87.5
   ],
   [
    64.3,
    -90.7
   ],
   [
    63.3,
    -90.5
   ],
   [
    62.8,
    -91.9
   ],
   [
    62.2,
    -92.3
   ],
   [
    61.1,
    -93.8
   ],
   [
    60.0,
    -94.2
   ],
   [
    60.0,
    -102.0
   ]
  ],
  [
   [
    62.6,
    -70.2
   ],
   [
    62.9,
    -69.5
   ],
   [
    63.7,
    -68.5
   ],
   [
    64.2,
    -76.5
   ],
   [
    65.5,
    -78.0
   ],
   [
    66.5,
    -82.0
   ],
   [
    68.0,
    -82.5
   ],
   [
    68.8,
    -81.2
   ],
   [
    69.4,
    -81.8
   ],
   [
    70.5,
    -82.0
   ],
   [
    71.5,
    -85.0
   ],
   [
    72.8,
    -85.5
   ],
   [
    73.3,
    -85.0
   ],
   [
    73.8,
    -80.0
   ],
   [
    73.0,
    -77.0
   ],
   [
    72.5,
    -78.3
   ],
   [
    71.0,
    -72.0
   ],
   [
    70.5,
    -68.6
   ],
   [
    68.5,
    -66.0
   ],
   [
    67.6,
    -64.0
   ],
   [
    66.1,
    -65.7
   ],
   [
    64.5,
    -66.5
   ],
   [
    63.0,
    -68.0
   ],
   [
    62.6,
    -70.2
   ]
  ],
  [
   [
    68.5,
    -82.5
   ],
   [
    68.8,
    -81.0
   ],
   [
    69.4,
    -81.6
   ],
   [
    69.8,
    -82.5
   ],
   [
    69.5,
    -84.0
   ],
   [
    68.7,
    -83.5
   ],
   [
    68.5,
    -82.5
   ]
  ],
  [
   [
    64.1,
    -76.8
   ],
   [
    64.4,
    -76.3
   ],
   [
    64.3,
    -75.8
   ],
   [
    64.0,
    -76.2
   ],
   [
    64.1,
    -76.8
   ]
  ],
  [
   [
    67.3,
    -64.6
   ],
   [
    67.8,
    -63.7
   ],
   [
    67.9,
    -64.3
   ],
   [
    67.4,
    -64.8
   ],
   [
    67.3,
    -64.6
   ]
  ],
  [
   [
    68.7,
    -107.0
   ],
   [
    68.9,
    -104.8
   ],
   [
    69.8,
    -104.8
   ],
   [
    70.5,
    -108.0
   ],
   [
    71.0,
    -112.0
   ],
   [
    70.2,
    -114.0
   ],
   [
    69.3,
    -111.0
   ],
   [
    68.7,
    -107.0
   ]
  ],
  [
   [
    68.6,
    -95.8
   ],
   [
    69.0,
    -96.5
   ],
   [
    69.2,
    -94.5
   ],
   [
    68.7,
    -93.8
   ],
   [
    68.6,
    -95.8
   ]
  ],
  [
   [
    64.1,
    -83.2
   ],
   [
    64.8,
    -84.5
   ],
   [
    65.5,
    -82.0
   ],
   [
    64.8,
    -80.0
   ],
   [
    64.0,
    -81.5
   ],
   [
    64.1,
    -83.2
   ]
  ],
  [
   [
    74.5,
    -95.2
   ],
   [
    75.2,
    -95.5
   ],
   [
    75.3,
    -93.5
   ],
   [
    74.4,
    -93.0
   ],
   [
    74.5,
    -95.2
   ]
  ],
  [
   [
    76.4,
    -82.9
   ],
   [
    77.5,
    -85.0
   ],
   [
    79.0,
    -85.0
   ],
   [
    81.0,
    -82.0
   ],
   [
    82.5,
    -75.0
   ],
   [
    83.0,
    -65.0
   ],
   [
    81.5,
    -62.0
   ],
   [
    79.5,
    -66.0
   ],
   [
    77.5,
    -72.0
   ],
   [
    76.5,
    -78.0
   ],
   [
    76.4,
    -82.9
   ]
  ],
  [
   [
    74.5,
    -90.0
   ],
   [
    75.5,
    -88.0
   ],
   [
    76.0,
    -84.0
   ],
   [
    75.0,
    -82.0
   ],
   [
    74.3,
    -86.0
   ],
   [
    74.5,
    -90.0
   ]
  ],
  [
   [
    78.0,
    -92.0
   ],
   [
    79.5,
    -90.0
   ],
   [
    80.5,
    -88.0
   ],
   [
    79.0,
    -85.0
   ],
   [
    78.0,
    -92.0
   ]
  ],
  [
   [
    75.5,
    -100.0
   ],
   [
    76.5,
    -98.0
   ],
   [
    76.0,
    -95.0
   ],
   [
    75.3,
    -97.0
   ],
   [
    75.5,
    -100.0
   ]
  ],
  [
   [
    56.5,
    -79.2
   ],
   [
    56.8,
    -79.8
   ],
   [
    56.9,
    -78.8
   ],
   [
    56.4,
    -78.7
   ],
   [
    56.5,
    -79.2
   ]
  ],
  [
   [
    67.35,
    -64.45
   ],
   [
    67.35,
    -63.62
   ],
   [
    67.77,
    -63.62
   ],
   [
    67.77,
    -64.45
   ],
   [
    67.35,
    -64.45
   ]
  ],
  [
   [
    69.32,
    -93.95
   ],
   [
    69.32,
    -93.12
   ],
   [
    69.75,
    -93.12
   ],
   [
    69.75,
    -93.95
   ],
   [
    69.32,
    -93.95
   ]
  ],
  [
   [
    62.62,
    -70.28
   ],
   [
    62.62,
    -69.46
   ],
   [
    63.07,
    -69.46
   ],
   [
    63.07,
    -70.28
   ],
   [
    62.62,
    -70.28
   ]
  ],
  [
   [
    62.5,
    -82.0
   ],
   [
    63.0,
    -83.0
   ],
   [
    63.2,
    -81.0
   ],
   [
    62.5,
    -82.0
   ]
  ]
 ],
 "seaPolygons": [
  [
   [
    51.0,
    -95.0
   ],
   [
    63.0,
    -94.5
   ],
   [
    61.1,
    -94.1
   ],
   [
    62.2,
    -92.6
   ],
   [
    62.8,
    -92.1
   ],
   [
    63.3,
    -90.7
   ],
   [
    64.0,
    -85.0
   ],
   [
    64.1,
    -83.2
   ],
   [
    63.0,
    -80.0
   ],
   [
    60.0,
    -78.0
   ],
   [
    56.0,
    -78.0
   ],
   [
    51.0,
    -79.0
   ],
   [
    51.0,
    -95.0
   ]
  ],
  [
   [
    63.0,
    -68.0
   ],
   [
    64.5,
    -66.5
   ],
   [
    66.1,
    -65.7
   ],
   [
    67.6,
    -64.0
   ],
   [
    68.5,
    -66.0
   ],
   [
    70.5,
    -68.6
   ],
   [
    72.0,
    -62.0
   ],
   [
    70.0,
    -58.0
   ],
   [
    64.0,
    -58.0
   ],
   [
    60.0,
    -64.0
   ],
   [
    62.8,
    -69.9
   ],
   [
    63.0,
    -68.0
   ]
  ],
  [
   [
    66.5,
    -86.2
   ],
   [
    68.5,
    -89.8
   ],
   [
    69.4,
    -90.5
   ],
   [
    69.6,
    -93.5
   ],
   [
    68.6,
    -93.5
   ],
   [
    68.0,
    -88.0
   ],
   [
    66.5,
    -86.2
   ]
  ],
  [
   [
    68.0,
    -115.0
   ],
   [
    70.0,
    -120.0
   ],
   [
    73.0,
    -120.0
   ],
   [
    76.0,
    -110.0
   ],
   [
    78.0,
    -100.0
   ],
   [
    80.0,
    -95.0
   ],
   [
    84.0,
    -90.0
   ],
   [
    84.0,
    -60.0
   ],
   [
    82.5,
    -62.0
   ],
   [
    83.0,
    -65.0
   ],
   [
    82.5,
    -75.0
   ],
   [
    81.0,
    -82.0
   ],
   [
    79.0,
    -85.0
   ],
   [
    77.5,
    -85.0
   ],
   [
    76.4,
    -82.9
   ],
   [
    74.7,
    -94.8
   ],
   [
    73.0,
    -85.2
   ],
   [
    71.5,
    -85.0
   ],
   [
    70.0,
    -90.0
   ],
   [
    69.1,
    -105.1
   ],
   [
    68.0,
    -115.0
   ]
  ]
 ],
 "peaks": [
  {
   "name": "Barbeau Peak",
   "lat": 81.917,
   "lon": -75.017,
   "elevM": 2616
  },
  {
   "name": "Mount Odin",
   "lat": 66.55,
   "lon": -65.433,
   "elevM": 2147
  },
  {
   "name": "Mount Thor",
   "lat": 66.533,
   "lon": -65.317,
   "elevM": 1675
  },
  {
   "name": "Angilaaq Mountain",
   "lat": 66.7,
   "lon": -64.5,
   "elevM": 1950
  }
 ],
 "ridges": [
  {
   "points": [
    [
     64.5,
     -66.5
    ],
    [
     66.1,
     -65.7
    ],
    [
     67.6,
     -64.0
    ],
    [
     70.5,
     -68.6
    ],
    [
     72.7,
     -78.0
    ]
   ],
   "heightM": 1600,
   "widthDeg": 0.9
  },
  {
   "points": [
    [
     76.4,
     -82.9
    ],
    [
     78.5,
     -82.0
    ],
    [
     81.0,
     -78.0
    ],
    [
     81.9,
     -75.0
    ]
   ],
   "heightM": 1900,
   "widthDeg": 1.2
  },
  {
   "points": [
    [
     62.8,
     -92.1
    ],
    [
     64.3,
     -96.0
    ],
    [
     66.5,
     -98.0
    ]
   ],
   "heightM": 500,
   "widthDeg": 1.2
  }
 ],
 "zones": [
  {
   "id": "alpine",
   "name": "Alpine / Ice Caps",
   "trees": "rock, Penny/Barnes ice caps, glaciers",
   "lat": 66.8,
   "lon": -65.5,
   "tint": "#c9d4dc"
  },
  {
   "id": "subalpine",
   "name": "Low Arctic Shrub",
   "trees": "dwarf birch, willow, sedge",
   "lat": 63.0,
   "lon": -92.0,
   "tint": "#7d8f52"
  },
  {
   "id": "boreal",
   "name": "Treeline Fringe (south Kivalliq)",
   "trees": "sparse spruce near treeline",
   "lat": 60.5,
   "lon": -97.0,
   "tint": "#4a7d4f"
  },
  {
   "id": "tundra",
   "name": "Arctic Tundra / Polar Desert",
   "trees": "treeless tundra to polar desert, permafrost",
   "lat": 72.0,
   "lon": -85.0,
   "tint": "#96986e"
  }
 ],
 "zoneBands": [
  {
   "maxLat": 61.5,
   "id": "boreal"
  },
  {
   "maxLat": 66.0,
   "id": "subalpine"
  },
  {
   "maxLat": 90,
   "id": "tundra"
  }
 ],
 "infoLines": [
  "Register: 25 communities plotted — Merlin REM (nunavut.html) verbatim 25 is already complete: 1 city (Iqaluit) + 24 hamlets = Government of Nunavut total, zero official patches needed (gold dots all REM). Old+new names kept visible: Cape Dorset (Kinngait), Hall Beach (Sanirajak). Populations 2021 census.",
  "Layer 1 terrain: 1 unit = 1 metre, scale-to-fit zoom from whole Nunavut (Canada largest territory, Arctic Archipelago to Ellesmere Island) down to one street. Barbeau Peak 2,616 m true, Baffin ranges/ice caps, mainland shield, tundra to polar desert. Simplified island/coast polygons, interpolated relief, not a DEM/survey. Zoom ceiling raised generic for Nunavut scale.",
  "Layer 2 water/ice: Hudson Bay, Baffin Bay, Foxe Basin, Arctic Ocean, Northwest Passage; Nettilling/Amadjuak/Baker/Dubawnt lakes; Thelon/Kazan/Coppermine/Back rivers. Sea ice is the real winter surface (travel, hunting) — modelled geometry is open-water/seasonal, named honestly. Simplified shorelines, representative river widths.",
  "Layer 3 placement validation: every register point checked against simplified island/mainland polygons (Baffin, Victoria, King William, Southampton, Cornwallis, Ellesmere, Belcher, mainland) and anchor distances. Signposts name + type, footprint discs population-tier symbols.",
  "Layer 4 roads + streetlights: HONEST — no roads connect Nunavut communities to each other or to southern Canada. Only inter-community road is Arctic Bay–Nanisivik 21 km; plus private mine roads (Baker Lake–Meadowbank ~110 km, Rankin–Meliadine) and local community streets (Iqaluit Federal Road/Mivvik/Niaqunngusiariaq etc.). Streetlights modelled in communities. Winter snowmobile/ice travel is life layer, not highway.",
  "Layer 5 rail: HONEST NONE — Nunavut has no railway, no stations, no trains. Empty layer by design, nothing invented. (Mary River mine railway proposals are not operating passenger/freight rail to communities.)",
  "Layer 6 crossings: no inter-community bridges/tunnels/ferries — annual summer sealift is the crossing system: Iqaluit deep-sea port (opened 2023, only deep-sea port), sealift beaches elsewhere (barge landing, no dock), Nanisivik naval facility, Sylvia Grinnell bridge local. Sealift modelled seasonal, not live.",
  "Layer 7 power + water/sewer underground: NO territorial grid, NO transmission corridors — each of 25 communities is a standalone Qulliq Energy diesel island (fuel by sealift, year storage in tank farms), modelled capacities by community size where plant MW not published per-site in this pass; trucked water/sewage + utilidors on continuous permafrost; underground mines (Meadowbank, Meliadine, Hope Bay, Mary River). Kivalliq Hydro-Fibre Link is proposed, not built — not drawn.",
  "Layer 8 built + addresses: Legislative Assembly, St Jude igloo cathedral, Aqsarniit, Rankin inuksuk, Mount Thor; modelled clusters by population (archetypes not footprints, houses on piles for permafrost named); local named streets with modelled ranges.",
  "Layer 9 nature: Quttinirpaaq/Sirmilik/Ukkusiksalik/Auyuittuq/Qausuittuq national parks at researched areas (simplified discs) + Iqaluit territorial parks; HONEST no farms (no agriculture at scale; greenhouse/local food named in evidence gap); tundra/polar-desert zones; picnic tables labelled estimates at Iqaluit parks only.",
  "Airports layer (critical north — the lifeline): 25 community airports (every community), Iqaluit 2,622 m paved, Rankin 1,829 m paved, Resolute 1,981 m, gravel strips representative lengths; 18 modelled routes 737/ATR/Twin Otter at true cruise speeds incl. Ottawa/Winnipeg/Yellowknife gateways — modelled pattern, not live/timetable/navigation. No roads means air + sealift only.",
  "Layer 10 life: local traffic only (Iqaluit 40 km/h, Arctic Bay–Nanisivik 60), sealift ships modelled summer, people density, 8 habitat patterns (polar bear, narwhal, beluga, caribou, musk ox, walrus, ptarmigan, Inuit dog), climate normals Iqaluit/Rankin/Cambridge Bay/Grise Fiord, polar day/night true local time.",
  "REM connected + wraps final: REM directory in-world (25 REM, 0 patches), type filter, target-lock, FLY THERE, MAP SEARCH cross-check only. Every layer wrapped mirrored (BC inventory + northern sea-ice/tundra/diesel/utilidor/sealift/winter-road/gravel-strip/inuksuk), dashed symbol lines, no bare surfaces, no magenta."
 ],
 "layerTitle": "1 unit = 1 metre · Nunavut REM connected + texture wraps final",
 "layerHeading": "REM connected + texture wraps final — true-size, scale-to-fit zoom, REM register.",
 "portals": [
  {
   "label": "Yukon True Size",
   "short": "YUKON",
   "route": "/yukon",
   "kind": "city"
  },
  {
   "label": "Northwest Territories True Size",
   "short": "NWT",
   "route": "/northwest-territories",
   "kind": "city"
  }
 ],
 "water": {
  "seaAnchors": [
   {
    "name": "Hudson Bay",
    "lat": 60.0,
    "lon": -86.0,
    "priority": 94
   },
   {
    "name": "Baffin Bay",
    "lat": 70.0,
    "lon": -60.0,
    "priority": 92
   },
   {
    "name": "Foxe Basin",
    "lat": 68.0,
    "lon": -87.0,
    "priority": 86
   },
   {
    "name": "Arctic Ocean",
    "lat": 80.0,
    "lon": -85.0,
    "priority": 90
   },
   {
    "name": "Northwest Passage",
    "lat": 73.5,
    "lon": -95.0,
    "priority": 88
   },
   {
    "name": "Davis Strait",
    "lat": 64.0,
    "lon": -58.0,
    "priority": 86
   }
  ],
  "lakes": [
   {
    "name": "Nettilling Lake",
    "lat": 66.5,
    "lon": -70.0,
    "rLat": 0.55,
    "rLon": 1.1,
    "rot": 0,
    "elevM": 30,
    "priority": 86
   },
   {
    "name": "Amadjuak Lake",
    "lat": 64.9,
    "lon": -70.8,
    "rLat": 0.45,
    "rLon": 0.9,
    "rot": 0,
    "elevM": 35,
    "priority": 82
   },
   {
    "name": "Baker Lake",
    "lat": 64.32,
    "lon": -96.02,
    "rLat": 0.18,
    "rLon": 0.55,
    "rot": 0,
    "elevM": 18,
    "priority": 84
   },
   {
    "name": "Dubawnt Lake",
    "lat": 63.2,
    "lon": -101.5,
    "rLat": 0.4,
    "rLon": 0.8,
    "rot": 0,
    "elevM": 240,
    "priority": 76
   },
   {
    "name": "Yathkyed Lake",
    "lat": 62.6,
    "lon": -98.0,
    "rLat": 0.35,
    "rLon": 0.7,
    "rot": 0,
    "elevM": 140,
    "priority": 72
   },
   {
    "name": "Ferguson Lake",
    "lat": 62.9,
    "lon": -96.8,
    "rLat": 0.2,
    "rLon": 0.45,
    "rot": 0,
    "elevM": 60,
    "priority": 68
   }
  ],
  "rivers": [
   {
    "name": "Thelon River",
    "lengthKm": 904,
    "widthM": 500,
    "priority": 88,
    "points": [
     [
      63.2,
      -101.5
     ],
     [
      64.0,
      -99.0
     ],
     [
      64.32,
      -96.02
     ],
     [
      64.0,
      -94.5
     ]
    ]
   },
   {
    "name": "Kazan River",
    "lengthKm": 732,
    "widthM": 400,
    "priority": 82,
    "points": [
     [
      62.6,
      -98.0
     ],
     [
      63.5,
      -96.5
     ],
     [
      64.32,
      -96.02
     ]
    ]
   },
   {
    "name": "Coppermine River",
    "lengthKm": 845,
    "widthM": 350,
    "priority": 82,
    "points": [
     [
      65.5,
      -112.0
     ],
     [
      66.8,
      -113.5
     ],
     [
      67.83,
      -115.1
     ]
    ]
   },
   {
    "name": "Back River",
    "lengthKm": 974,
    "widthM": 400,
    "priority": 80,
    "points": [
     [
      65.0,
      -105.0
     ],
     [
      66.5,
      -100.0
     ],
     [
      67.5,
      -95.0
     ]
    ]
   },
   {
    "name": "Sylvia Grinnell River",
    "lengthKm": 60,
    "widthM": 120,
    "priority": 74,
    "points": [
     [
      63.8,
      -68.8
     ],
     [
      63.75,
      -68.52
     ]
    ]
   }
  ],
  "waterfalls": [
   {
    "name": "Sylvia Grinnell Falls (Iqaluit)",
    "lat": 63.75,
    "lon": -68.55,
    "heightM": 10,
    "priority": 72
   }
  ],
  "summary": {
   "lakes": 6,
   "reservoirs": 0,
   "rivers": 5,
   "waterfalls": 1
  }
 },
 "placementSummary": {
  "total": 25,
  "inside": 25,
  "corrected": 0,
  "method": "simplified land-polygon + anchor-distance validation (modelled, not official polygon extraction)"
 },
 "roads": {
  "highways": [
   {
    "route": "—",
    "name": "Arctic Bay–Nanisivik road (only inter-community road, 21 km)",
    "cls": "local",
    "widthM": 8,
    "km": 21,
    "paths": [
     [
      [
       73.036,
       -85.153
      ],
      [
       73.06,
       -84.55
      ]
     ]
    ]
   },
   {
    "route": "—",
    "name": "Baker Lake–Meadowbank mine road (private, ~110 km)",
    "cls": "local",
    "widthM": 8,
    "km": 110,
    "paths": [
     [
      [
       64.319,
       -96.018
      ],
      [
       65.02,
       -96.07
      ]
     ]
    ]
   },
   {
    "route": "—",
    "name": "Rankin Inlet–Meliadine mine road",
    "cls": "local",
    "widthM": 8,
    "km": 25,
    "paths": [
     [
      [
       62.809,
       -92.085
      ],
      [
       62.88,
       -92.25
      ]
     ]
    ]
   }
  ],
  "streets": [
   {
    "name": "Federal Road",
    "city": "Iqaluit",
    "cls": "collector",
    "widthM": 10,
    "paths": [
     [
      [
       63.745,
       -68.53
      ],
      [
       63.755,
       -68.51
      ]
     ]
    ]
   },
   {
    "name": "Mivvik Street",
    "city": "Iqaluit",
    "cls": "local",
    "widthM": 9,
    "paths": [
     [
      [
       63.747,
       -68.525
      ],
      [
       63.752,
       -68.515
      ]
     ]
    ]
   },
   {
    "name": "Niaqunngusiariaq",
    "city": "Iqaluit",
    "cls": "local",
    "widthM": 9,
    "paths": [
     [
      [
       63.743,
       -68.522
      ],
      [
       63.75,
       -68.505
      ]
     ]
    ]
   },
   {
    "name": "Mivvik Street",
    "city": "Rankin Inlet",
    "cls": "local",
    "widthM": 9,
    "paths": [
     [
      [
       62.806,
       -92.092
      ],
      [
       62.812,
       -92.078
      ]
     ]
    ]
   },
   {
    "name": "Franklin Avenue",
    "city": "Cambridge Bay",
    "cls": "local",
    "widthM": 9,
    "paths": [
     [
      [
       69.114,
       -105.06
      ],
      [
       69.12,
       -105.045
      ]
     ]
    ]
   }
  ],
  "summary": {
   "routes": 3,
   "highwayKm": 156,
   "streets": 5,
   "heldStreetsMatched": 5
  }
 },
 "rail": {
  "lines": [],
  "stations": [],
  "services": [],
  "summary": {
   "trackSegmentsFetched": 0,
   "trackKm": 0,
   "mainKm": 0,
   "subdivisions": [],
   "stations": 0,
   "passengerStations": 0,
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
     "lat": 63.75,
     "lon": -68.55,
     "w": 14,
     "d": 60,
     "h": 10,
     "color": "#d8dee6",
     "wrap": "bridge-steel"
    },
    {
     "lat": 63.72,
     "lon": -68.55,
     "w": 180,
     "d": 90,
     "h": 16,
     "color": "#1d7fb8",
     "wrap": "ferry-terminal"
    },
    {
     "lat": 62.81,
     "lon": -92.09,
     "w": 180,
     "d": 90,
     "h": 16,
     "color": "#1d7fb8",
     "wrap": "ferry-terminal"
    },
    {
     "lat": 69.12,
     "lon": -105.05,
     "w": 140,
     "d": 90,
     "h": 14,
     "color": "#8a6d3b",
     "wrap": "sealift-beach"
    },
    {
     "lat": 73.06,
     "lon": -84.55,
     "w": 140,
     "d": 90,
     "h": 14,
     "color": "#8a6d3b",
     "wrap": "sealift-beach"
    },
    {
     "lat": 74.7,
     "lon": -94.83,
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
       62.81,
       -92.09
      ],
      [
       61.11,
       -94.06
      ],
      [
       60.0,
       -86.0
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
       63.72,
       -68.55
      ],
      [
       62.0,
       -65.0
      ],
      [
       60.0,
       -64.0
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
     "lat": 63.75,
     "lon": -68.55,
     "text": "Sylvia Grinnell River bridge (Iqaluit)",
     "sub": "bridge",
     "priority": 86,
     "lift": 70
    },
    {
     "lat": 63.72,
     "lon": -68.55,
     "text": "Iqaluit deep-sea port (opened 2023)",
     "sub": "deep-sea port",
     "priority": 80,
     "lift": 60
    },
    {
     "lat": 62.81,
     "lon": -92.09,
     "text": "Rankin Inlet sealift beach",
     "sub": "sealift beach — no dock, barge landing",
     "priority": 80,
     "lift": 60
    },
    {
     "lat": 69.12,
     "lon": -105.05,
     "text": "Cambridge Bay sealift beach",
     "sub": "sealift beach",
     "priority": 84,
     "lift": 70
    },
    {
     "lat": 73.06,
     "lon": -84.55,
     "text": "Nanisivik naval facility (Arctic Bay)",
     "sub": "naval refuelling facility",
     "priority": 84,
     "lift": 70
    },
    {
     "lat": 74.7,
     "lon": -94.83,
     "text": "Resolute sealift beach",
     "sub": "sealift beach",
     "priority": 84,
     "lift": 70
    }
   ],
   "movers": [
    {
     "points": [
      [
       62.81,
       -92.09
      ],
      [
       61.11,
       -94.06
      ],
      [
       60.0,
       -86.0
      ]
     ],
     "speedKmh": 6,
     "w": 28,
     "d": 110,
     "h": 18,
     "lift": 10,
     "color": "#eaf6ff",
     "wrap": "ferry-hull",
     "label": "Annual sealift resupply (modelled, summer only)",
     "sub": "NEAS / sealift carriers · modelled, not live",
     "maxAlt": 900000
    },
    {
     "points": [
      [
       63.72,
       -68.55
      ],
      [
       62.0,
       -65.0
      ],
      [
       60.0,
       -64.0
      ]
     ],
     "speedKmh": 6,
     "w": 28,
     "d": 110,
     "h": 18,
     "lift": 10,
     "color": "#eaf6ff",
     "wrap": "ferry-hull",
     "label": "Iqaluit deep-sea port sealift (modelled)",
     "sub": "Sealift carriers · modelled, not live",
     "maxAlt": 900000
    }
   ]
  },
  {
   "id": "utilities",
   "color": "#f5c542",
   "markers": [
    {
     "lat": 63.749,
     "lon": -68.52,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 62.809,
     "lon": -92.085,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 61.108,
     "lon": -94.057,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 69.117,
     "lon": -105.053,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 64.319,
     "lon": -96.018,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 69.376,
     "lon": -81.799,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 72.7,
     "lon": -77.959,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 76.42,
     "lon": -82.895,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 74.697,
     "lon": -94.829,
     "w": 200,
     "d": 130,
     "h": 36,
     "color": "#f5c542",
     "wrap": "diesel-plant"
    },
    {
     "lat": 63.76,
     "lon": -68.53,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 62.81,
     "lon": -92.09,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 69.12,
     "lon": -105.05,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 76.42,
     "lon": -82.9,
     "w": 140,
     "d": 100,
     "h": 18,
     "color": "#2e9db8",
     "wrap": "water-facility"
    },
    {
     "lat": 65.02,
     "lon": -96.07,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 62.88,
     "lon": -92.25,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 68.15,
     "lon": -106.6,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 71.3,
     "lon": -79.4,
     "w": 120,
     "d": 120,
     "h": 14,
     "lift": -70,
     "color": "#7a5c3e",
     "wrap": "underground-rock"
    },
    {
     "lat": 68.0,
     "lon": -90.0,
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
       63.76,
       -68.53
      ],
      [
       63.749,
       -68.52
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
     "lat": 63.749,
     "lon": -68.52,
     "text": "Iqaluit Diesel Plant (Qulliq)",
     "sub": "12 MW · Qulliq Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 62.809,
     "lon": -92.085,
     "text": "Rankin Inlet Diesel Plant",
     "sub": "6 MW · Qulliq Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 61.108,
     "lon": -94.057,
     "text": "Arviat Diesel Plant",
     "sub": "4 MW · Qulliq Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 69.117,
     "lon": -105.053,
     "text": "Cambridge Bay Diesel Plant",
     "sub": "4 MW · Qulliq Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 64.319,
     "lon": -96.018,
     "text": "Baker Lake Diesel Plant",
     "sub": "4 MW · Qulliq Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 69.376,
     "lon": -81.799,
     "text": "Igloolik Diesel Plant",
     "sub": "3 MW · Qulliq Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 72.7,
     "lon": -77.959,
     "text": "Pond Inlet Diesel Plant",
     "sub": "3 MW · Qulliq Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 76.42,
     "lon": -82.895,
     "text": "Grise Fiord Diesel Plant",
     "sub": "0.6 MW · Qulliq Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 74.697,
     "lon": -94.829,
     "text": "Resolute Diesel Plant",
     "sub": "1.2 MW · Qulliq Energy",
     "priority": 84,
     "lift": 90
    },
    {
     "lat": 63.76,
     "lon": -68.53,
     "text": "Iqaluit water treatment (Lake Geraldine)",
     "sub": "treated water, utilidor/trucked mix",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 62.81,
     "lon": -92.09,
     "text": "Rankin Inlet trucked water/sewage",
     "sub": "trucked delivery",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 69.12,
     "lon": -105.05,
     "text": "Cambridge Bay trucked water/sewage",
     "sub": "trucked delivery",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 76.42,
     "lon": -82.9,
     "text": "Grise Fiord trucked water/sewage",
     "sub": "trucked delivery, permafrost",
     "priority": 70,
     "lift": 60
    },
    {
     "lat": 65.02,
     "lon": -96.07,
     "text": "Meadowbank/Amaruq gold mine (Baker Lake)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 62.88,
     "lon": -92.25,
     "text": "Meliadine gold mine (Rankin Inlet)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 68.15,
     "lon": -106.6,
     "text": "Hope Bay gold mine (Kitikmeot)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 71.3,
     "lon": -79.4,
     "text": "Mary River iron mine (Baffin, Milne Inlet port)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    },
    {
     "lat": 68.0,
     "lon": -90.0,
     "text": "Permafrost (continuous, all Nunavut)",
     "sub": "underground",
     "priority": 68,
     "lift": 40
    }
   ],
   "movers": []
  },
  {
   "id": "built",
   "color": "#e8e4d8",
   "markers": [
    {
     "lat": 63.75,
     "lon": -68.522,
     "w": 70,
     "d": 70,
     "h": 18,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 63.748,
     "lon": -68.524,
     "w": 70,
     "d": 70,
     "h": 15,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 63.747,
     "lon": -68.518,
     "w": 70,
     "d": 70,
     "h": 25,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 62.81,
     "lon": -92.08,
     "w": 70,
     "d": 70,
     "h": 8,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 66.533,
     "lon": -65.317,
     "w": 70,
     "d": 70,
     "h": 120,
     "color": "#e8e4d8",
     "wrap": "landmark-stone"
    },
    {
     "lat": 63.74590813962369,
     "lon": -68.52994803300969,
     "w": 16.86586115974933,
     "d": 21.836891498416662,
     "h": 5.819629000102276,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.747680106323806,
     "lon": -68.53765775017197,
     "w": 30.34512734413147,
     "d": 31.71556459646672,
     "h": 6.984915412826932,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74963568134226,
     "lon": -68.51689198297449,
     "w": 15.55450666602701,
     "d": 22.415055019780993,
     "h": 5.656537482164706,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75541654427124,
     "lon": -68.52065412018239,
     "w": 31.511030601337552,
     "d": 18.23763256985694,
     "h": 5.023027597320466,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75006032054533,
     "lon": -68.52778618618537,
     "w": 20.571337685920298,
     "d": 14.456197276711464,
     "h": 16.68132499248042,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75035318564598,
     "lon": -68.52961438400746,
     "w": 20.05870746448636,
     "d": 34.05612143035978,
     "h": 5.696407752591457,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75534483873176,
     "lon": -68.51093457934121,
     "w": 23.798752467148006,
     "d": 33.47931271977723,
     "h": 5.033645198751463,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75061541699942,
     "lon": -68.52606951129599,
     "w": 22.28051549755037,
     "d": 28.00571805331856,
     "h": 19.612857142857145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74737097390881,
     "lon": -68.51764622934422,
     "w": 15.000494052655995,
     "d": 23.63784957304597,
     "h": 5.003445493473691,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74094667331432,
     "lon": -68.51933978944638,
     "w": 15.990610398352146,
     "d": 21.437242622487247,
     "h": 6.473616465244498,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.743942956770034,
     "lon": -68.51894749708255,
     "w": 17.115694775246084,
     "d": 25.251028498634696,
     "h": 5.119944775390406,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74849821659425,
     "lon": -68.53211132959731,
     "w": 31.789785170927644,
     "d": 17.39371216762811,
     "h": 19.612857142857145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.7512770916053,
     "lon": -68.53032359633883,
     "w": 21.429690771736205,
     "d": 20.24684339016676,
     "h": 6.641991385259573,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.747742874275005,
     "lon": -68.50547566356472,
     "w": 19.43828048929572,
     "d": 34.52401396539062,
     "h": 16.691734068722738,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74067908886703,
     "lon": -68.52216715530984,
     "w": 30.45607917290181,
     "d": 26.22426382638514,
     "h": 12.129496198139114,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74666115971389,
     "lon": -68.51724485627938,
     "w": 24.23939828388393,
     "d": 31.892880209721625,
     "h": 6.805072242609348,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75293016859058,
     "lon": -68.51901455210792,
     "w": 18.602771875448525,
     "d": 23.81481496617198,
     "h": 8.626958015132626,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74620126678517,
     "lon": -68.51280230267199,
     "w": 32.87190683186054,
     "d": 31.177886608056724,
     "h": 7.323521777254546,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.744300598850465,
     "lon": -68.51961160489229,
     "w": 17.33933105226606,
     "d": 32.27761691622436,
     "h": 19.612857142857145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75457080544601,
     "lon": -68.51499833326132,
     "w": 31.425631882622838,
     "d": 34.232478809542954,
     "h": 5.900999011994579,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.752443363407835,
     "lon": -68.51336926500973,
     "w": 25.883652807213366,
     "d": 21.047121852636337,
     "h": 6.8048815332552195,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75419948015198,
     "lon": -68.52081725467387,
     "w": 22.74228459969163,
     "d": 35.88856182154268,
     "h": 13.024429213395717,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.750893983228,
     "lon": -68.51847567992819,
     "w": 17.63309663068503,
     "d": 30.51919342763722,
     "h": 5.0087498165418065,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.752190391207925,
     "lon": -68.5232901295584,
     "w": 19.792483350262046,
     "d": 33.42296882066876,
     "h": 5.048764414951466,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.7573781990739,
     "lon": -68.51577858590693,
     "w": 17.92843956220895,
     "d": 21.9588292427361,
     "h": 14.847223358478235,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.743932520634615,
     "lon": -68.53120597902074,
     "w": 32.980082623660564,
     "d": 16.569157014600933,
     "h": 6.31798782472104,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74299503564229,
     "lon": -68.52578757137614,
     "w": 35.50856521632522,
     "d": 24.291733419522643,
     "h": 7.057456230856891,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75519636616518,
     "lon": -68.52946614583583,
     "w": 30.20632860995829,
     "d": 20.568759460933506,
     "h": 16.15627132077577,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75168313205937,
     "lon": -68.5346070808976,
     "w": 19.439579077996314,
     "d": 32.9521025493741,
     "h": 8.520948093050318,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74579330447855,
     "lon": -68.52855181160386,
     "w": 19.499017219990492,
     "d": 18.777152999304235,
     "h": 5.912441468301183,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75423434625641,
     "lon": -68.52569386594136,
     "w": 14.634072723798454,
     "d": 31.15039455331862,
     "h": 5.796007711026268,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.7534231687305,
     "lon": -68.52187160129697,
     "w": 23.265736578032374,
     "d": 16.012983703054488,
     "h": 7.655722429088293,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74064164766178,
     "lon": -68.5159304289291,
     "w": 35.5645408751443,
     "d": 23.14750623330474,
     "h": 7.090531404796737,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.740984365574164,
     "lon": -68.5263753872512,
     "w": 21.01543226838112,
     "d": 20.423622506670654,
     "h": 10.7887868561757,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.7463212942175,
     "lon": -68.52223192493511,
     "w": 22.66948643978685,
     "d": 14.6256915461272,
     "h": 5.052788281389202,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.747485117493184,
     "lon": -68.53739010052657,
     "w": 17.95893986709416,
     "d": 15.376804915256798,
     "h": 5.000104859766069,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75686179867531,
     "lon": -68.52319674795386,
     "w": 34.50152994785458,
     "d": 15.281708881258965,
     "h": 10.77999144496683,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.746186492492335,
     "lon": -68.51836926238634,
     "w": 16.496785540133715,
     "d": 15.033239952288568,
     "h": 8.13183092220974,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.748251780125045,
     "lon": -68.5239826913862,
     "w": 20.123871038667858,
     "d": 29.584091873839498,
     "h": 5.059450911140302,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.753279413605334,
     "lon": -68.51270258474786,
     "w": 22.48146173916757,
     "d": 29.05575475189835,
     "h": 19.612857142857145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74869469428351,
     "lon": -68.50799766205408,
     "w": 33.87473090458661,
     "d": 25.4840945340693,
     "h": 5.415984111557624,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.746900504301394,
     "lon": -68.53415053523197,
     "w": 18.55154127627611,
     "d": 28.61757245194167,
     "h": 5.000029426308201,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75055742576274,
     "lon": -68.53073482487319,
     "w": 29.638935848139226,
     "d": 35.99876772426069,
     "h": 19.612857142857145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74710988034488,
     "lon": -68.51016921788136,
     "w": 15.026399308815598,
     "d": 24.73560229409486,
     "h": 13.08465673404568,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74732323323747,
     "lon": -68.53845931196058,
     "w": 23.441583358682692,
     "d": 27.244780264794827,
     "h": 5.045406234268845,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74745179362244,
     "lon": -68.51757169098737,
     "w": 17.072969015687704,
     "d": 28.22415208723396,
     "h": 8.795234804388475,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74804257631778,
     "lon": -68.51654864435888,
     "w": 14.760763364844024,
     "d": 34.94300420023501,
     "h": 9.205371473099756,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75275150128351,
     "lon": -68.50987464929032,
     "w": 23.359862996265292,
     "d": 33.49025444034487,
     "h": 7.259068063680489,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.752768334113135,
     "lon": -68.50328332118802,
     "w": 17.694588568992913,
     "d": 15.88654000684619,
     "h": 5.356227667931343,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75546198608687,
     "lon": -68.5205957494096,
     "w": 14.44934867322445,
     "d": 21.22382942121476,
     "h": 14.542262064177352,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.7462350070564,
     "lon": -68.51733739057767,
     "w": 20.26231901999563,
     "d": 25.618763772770762,
     "h": 5.274223289623125,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74472416853536,
     "lon": -68.52748262504535,
     "w": 32.994072230532765,
     "d": 31.024187547154725,
     "h": 10.49029543427033,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75160263886426,
     "lon": -68.5326495619096,
     "w": 14.920147330500185,
     "d": 18.853134632110596,
     "h": 7.174218946854971,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.750091293110295,
     "lon": -68.51091348719734,
     "w": 30.653081867843866,
     "d": 17.398908264003694,
     "h": 19.612857142857145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75290286095064,
     "lon": -68.52686600715077,
     "w": 15.079242195002735,
     "d": 19.23290698416531,
     "h": 11.296369531123256,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74652755616457,
     "lon": -68.50424108874428,
     "w": 14.770607402548194,
     "d": 30.621910319663584,
     "h": 5.694306280664918,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.755732947146114,
     "lon": -68.51658955453209,
     "w": 24.276929114945233,
     "d": 18.126548279076815,
     "h": 12.418265036211082,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.750461688997525,
     "lon": -68.53655445705186,
     "w": 33.52120950073004,
     "d": 20.894561688415706,
     "h": 5.088025250016559,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.754403185427705,
     "lon": -68.5077154491452,
     "w": 33.92141848709434,
     "d": 26.53356940113008,
     "h": 18.52785835927211,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.751456271953515,
     "lon": -68.50269538577498,
     "w": 21.666318068280816,
     "d": 21.36695795226842,
     "h": 14.77741158337911,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.744172192995194,
     "lon": -68.5300310976366,
     "w": 25.45627246145159,
     "d": 26.08563093096018,
     "h": 6.180836261616878,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74379335470224,
     "lon": -68.50435170024468,
     "w": 24.539835583418608,
     "d": 32.09602929558605,
     "h": 5.121183674411264,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.748665362928016,
     "lon": -68.5018590636248,
     "w": 14.62283322494477,
     "d": 34.81919481791556,
     "h": 19.612857142857145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74790610797872,
     "lon": -68.50770325641129,
     "w": 29.634387401863933,
     "d": 34.19291751924902,
     "h": 7.544174156913492,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74522430059694,
     "lon": -68.5068742369999,
     "w": 22.487116617150605,
     "d": 17.11864724382758,
     "h": 6.202922185957099,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74707840472038,
     "lon": -68.53264323971678,
     "w": 15.444957315921783,
     "d": 28.49409573059529,
     "h": 5.333459813029902,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75373606277121,
     "lon": -68.50610216866899,
     "w": 15.292206234298646,
     "d": 23.232724709436297,
     "h": 8.345979583987733,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75354891952486,
     "lon": -68.52769310202794,
     "w": 22.293052898719907,
     "d": 35.32898461539298,
     "h": 5.003374403385626,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.747947140183676,
     "lon": -68.51619344652924,
     "w": 34.24796442780644,
     "d": 22.30223162472248,
     "h": 5.032112942080066,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75450928413773,
     "lon": -68.53141549841423,
     "w": 15.952201414853334,
     "d": 14.601350448094308,
     "h": 5.000587377283734,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.740785504968876,
     "lon": -68.5203170975418,
     "w": 32.32690785359591,
     "d": 32.15344393439591,
     "h": 16.132588623080146,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75415242866247,
     "lon": -68.5076035853711,
     "w": 16.274483328685164,
     "d": 17.702551246620715,
     "h": 5.130653370307707,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74792786548008,
     "lon": -68.50440283861124,
     "w": 29.24837647844106,
     "d": 23.459249559789896,
     "h": 5.002233774607851,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.743008106285686,
     "lon": -68.51375623186603,
     "w": 31.927966691553593,
     "d": 21.981728727929294,
     "h": 5.014443361310957,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75281324698924,
     "lon": -68.53169286653085,
     "w": 15.352656199596822,
     "d": 27.49898268841207,
     "h": 9.817847607471847,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75525441600276,
     "lon": -68.51732794435499,
     "w": 21.046311939135194,
     "d": 33.86132497061044,
     "h": 7.618452818623043,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74971650624539,
     "lon": -68.53204953537167,
     "w": 21.242496483959258,
     "d": 19.90806519240141,
     "h": 5.325758182042586,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.751832943064024,
     "lon": -68.5151510240315,
     "w": 18.314472880214453,
     "d": 17.45583394076675,
     "h": 5.303692323974967,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.74619768528739,
     "lon": -68.52152042788796,
     "w": 26.151495683006942,
     "d": 15.749974707141519,
     "h": 12.875355961935618,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.75418060455074,
     "lon": -68.51384031258978,
     "w": 26.018325908109546,
     "d": 34.97747928742319,
     "h": 19.612857142857145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.754401903725146,
     "lon": -68.51507000126888,
     "w": 25.23710792977363,
     "d": 14.215715151280165,
     "h": 6.88389802564122,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.7437725663795,
     "lon": -68.50648015230428,
     "w": 28.12121571600437,
     "d": 18.544541063718498,
     "h": 6.959528820658408,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.0325328369101,
     "lon": -85.15416441157495,
     "w": 15.640556774102151,
     "d": 18.509871719405055,
     "h": 5.38605396243632,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.03518320919815,
     "lon": -85.1612763455167,
     "w": 30.746812047436833,
     "d": 29.496335280127823,
     "h": 7.263108352337216,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.03427783347915,
     "lon": -85.14220895290006,
     "w": 24.456721962429583,
     "d": 26.26748862862587,
     "h": 10.42,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.03789748332964,
     "lon": -85.14253622979842,
     "w": 17.79532826319337,
     "d": 22.21338144596666,
     "h": 8.75799781475859,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.03813253797973,
     "lon": -85.14619715043719,
     "w": 23.96409701835364,
     "d": 32.41241415031254,
     "h": 5.456496038331488,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.03705511367416,
     "lon": -85.14427850490873,
     "w": 35.04905875585973,
     "d": 29.99207450542599,
     "h": 10.42,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.03569056990166,
     "lon": -85.1592724630867,
     "w": 21.828196530230343,
     "d": 35.965413708239794,
     "h": 9.14636835088714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.03880950833835,
     "lon": -85.14765348106347,
     "w": 34.28334849327803,
     "d": 23.980208824388683,
     "h": 8.28601426737013,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.0344398625411,
     "lon": -85.15456436515217,
     "w": 35.761323302052915,
     "d": 23.189258074387908,
     "h": 5.38122007096232,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.03831648013507,
     "lon": -85.16059970624406,
     "w": 26.84051422215998,
     "d": 15.792983134277165,
     "h": 5.102877356902416,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 73.03234178590374,
     "lon": -85.1519334287062,
     "w": 18.547386773861945,
     "d": 29.86814994364977,
     "h": 5.0521914732753475,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10551893881587,
     "lon": -94.0566526821306,
     "w": 24.09689311310649,
     "d": 19.448646589182317,
     "h": 8.02491207834849,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.107689276844496,
     "lon": -94.04897697911058,
     "w": 31.67249536793679,
     "d": 35.71025841869414,
     "h": 8.544616874234801,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.1105303247088,
     "lon": -94.06054008940836,
     "w": 16.50710087828338,
     "d": 17.938727342523634,
     "h": 12.84252928236194,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.1094543573422,
     "lon": -94.04797080130152,
     "w": 15.290326667018235,
     "d": 30.08478718623519,
     "h": 5.001527620694125,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10808894167092,
     "lon": -94.06405715844596,
     "w": 33.694737643003464,
     "d": 23.32981629949063,
     "h": 5.04498095879384,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.11098528648512,
     "lon": -94.05409787600762,
     "w": 18.145810580812395,
     "d": 28.808908415958285,
     "h": 8.321142144501176,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.107108801178576,
     "lon": -94.05567502660932,
     "w": 23.625186102464795,
     "d": 26.032159951515496,
     "h": 8.378094346268842,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10593925234885,
     "lon": -94.05937012677147,
     "w": 32.631441907025874,
     "d": 16.735050663352013,
     "h": 5.0227205322472495,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.111379690292445,
     "lon": -94.04956629536828,
     "w": 19.49380274489522,
     "d": 20.014847449027002,
     "h": 6.775223332312981,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.1109485347555,
     "lon": -94.05638656606695,
     "w": 26.60756994318217,
     "d": 22.70543530769646,
     "h": 7.273274134233871,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10470814028112,
     "lon": -94.05582982367277,
     "w": 20.84170917235315,
     "d": 21.54815831873566,
     "h": 11.726654468872244,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10987386161752,
     "lon": -94.06343776661737,
     "w": 26.231294055469334,
     "d": 18.288412306457758,
     "h": 9.697470948434251,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.1042883837275,
     "lon": -94.05213064709417,
     "w": 14.82154680043459,
     "d": 34.76066848170012,
     "h": 13.091428571428573,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.11099931831468,
     "lon": -94.06112299189019,
     "w": 18.05812536086887,
     "d": 35.84005229733884,
     "h": 13.091428571428573,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.109511297733356,
     "lon": -94.06568187214208,
     "w": 26.72696446813643,
     "d": 35.16199347842485,
     "h": 5.680909121194192,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.11258707400175,
     "lon": -94.05691181059767,
     "w": 23.3563559288159,
     "d": 17.094608329236507,
     "h": 5.000000017253929,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.11068805666977,
     "lon": -94.05932014127919,
     "w": 26.122264739125967,
     "d": 19.551579057238996,
     "h": 5.2127839292198015,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.1045869433811,
     "lon": -94.06307203594042,
     "w": 14.156108158640563,
     "d": 24.92886675335467,
     "h": 13.091428571428573,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10828292879543,
     "lon": -94.05361246747968,
     "w": 22.41254092566669,
     "d": 26.659730532206595,
     "h": 5.066055979417704,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.107623399025755,
     "lon": -94.0498851689616,
     "w": 26.293318239040673,
     "d": 32.418063055723906,
     "h": 8.481826206768087,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.111237139772065,
     "lon": -94.0542522406245,
     "w": 31.72979311645031,
     "d": 28.69910356681794,
     "h": 11.551510781005202,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.111717497599614,
     "lon": -94.06253124280538,
     "w": 16.853438845835626,
     "d": 31.05494466237724,
     "h": 5.085951131025304,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.112604200903405,
     "lon": -94.05243315581771,
     "w": 15.826917739585042,
     "d": 34.99316028971225,
     "h": 13.042100898861277,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.107906776022936,
     "lon": -94.06615429640459,
     "w": 31.22042748425156,
     "d": 28.28871899843216,
     "h": 13.091428571428573,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10764298309605,
     "lon": -94.0580116469197,
     "w": 27.519121441990137,
     "d": 26.24262589868158,
     "h": 10.490041631589762,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.112336611639215,
     "lon": -94.05693059061238,
     "w": 15.64361813198775,
     "d": 19.607031332328916,
     "h": 5.036008814608589,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10796262785452,
     "lon": -94.0602920300154,
     "w": 16.341216316446662,
     "d": 23.041762159205973,
     "h": 5.050793982204635,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10695390138228,
     "lon": -94.06006766148015,
     "w": 16.098355089314282,
     "d": 30.48177318647504,
     "h": 5.136163687554615,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10766933286656,
     "lon": -94.0610061341901,
     "w": 30.74940975755453,
     "d": 20.213305453769863,
     "h": 5.0003079886051,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10489093268275,
     "lon": -94.06476400710777,
     "w": 18.48579919245094,
     "d": 34.878428345546126,
     "h": 13.091428571428573,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 61.10807129733373,
     "lon": -94.05606761619279,
     "w": 23.637608477845788,
     "d": 18.644198288209736,
     "h": 13.091428571428573,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31800368997244,
     "lon": -96.01509219531754,
     "w": 26.143097796477377,
     "d": 33.938819743692875,
     "h": 11.944285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.321431380536,
     "lon": -96.02688442860185,
     "w": 30.410912465304136,
     "d": 19.823774411343038,
     "h": 8.412160312238843,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31886946119586,
     "lon": -96.02542712882277,
     "w": 31.467141184024513,
     "d": 25.13852676190436,
     "h": 5.454864611614048,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.32325992119125,
     "lon": -96.02214732964657,
     "w": 35.61288091354072,
     "d": 20.461838954128325,
     "h": 5.389521411214477,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31838872123728,
     "lon": -96.01372363248232,
     "w": 34.44340930599719,
     "d": 18.942898716777563,
     "h": 6.260410973009513,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31813179881996,
     "lon": -96.01083855652486,
     "w": 15.38830840587616,
     "d": 26.646116244606674,
     "h": 11.944285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31612232640612,
     "lon": -96.01987941377406,
     "w": 33.265944010578096,
     "d": 24.989496571943164,
     "h": 5.268818596987382,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.32059678267369,
     "lon": -96.02597975917782,
     "w": 25.129655884578824,
     "d": 28.236819204874337,
     "h": 8.220807469183626,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.3196564413424,
     "lon": -96.00942582846751,
     "w": 14.285263166762888,
     "d": 31.35995115339756,
     "h": 5.079090660673545,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31879110033368,
     "lon": -96.02423116520569,
     "w": 24.75293718650937,
     "d": 17.84062548633665,
     "h": 11.944285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31862138499466,
     "lon": -96.0150499857552,
     "w": 23.47806433867663,
     "d": 28.820632399991155,
     "h": 5.00353859670654,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.32128455251745,
     "lon": -96.02153595919575,
     "w": 22.427768176421523,
     "d": 18.00712674949318,
     "h": 11.944285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31678143730053,
     "lon": -96.02714539430995,
     "w": 32.74584691692144,
     "d": 29.259180430322886,
     "h": 9.036458142108241,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31779471935866,
     "lon": -96.0122063376213,
     "w": 21.4964417591691,
     "d": 22.497848744504154,
     "h": 5.313568360962711,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31699865679326,
     "lon": -96.00962544039383,
     "w": 14.869112863205373,
     "d": 22.172855457291007,
     "h": 5.266810876788418,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.3180573212169,
     "lon": -96.0086721389235,
     "w": 33.008298302069306,
     "d": 23.841221098788083,
     "h": 11.944285714285714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31893556236535,
     "lon": -96.01679084521929,
     "w": 32.11958747450262,
     "d": 23.22481983155012,
     "h": 5.047981254202774,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.32310707932203,
     "lon": -96.02234771776504,
     "w": 18.018317248672247,
     "d": 29.156406967900693,
     "h": 5.108277876415765,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31785602311626,
     "lon": -96.0221147285959,
     "w": 26.614932822994888,
     "d": 32.82587174512446,
     "h": 6.68438636347949,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31942604612978,
     "lon": -96.02315593408083,
     "w": 15.802761955186725,
     "d": 14.654683955945075,
     "h": 5.8397798620213175,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31841374195702,
     "lon": -96.02829289873334,
     "w": 32.738707778044045,
     "d": 14.671806376427412,
     "h": 5.764498112811024,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.31730550868826,
     "lon": -96.02271550336658,
     "w": 34.67986603081226,
     "d": 23.559098961763084,
     "h": 10.352997930637375,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11906076924254,
     "lon": -105.06063440902132,
     "w": 14.592859766446054,
     "d": 30.420486507937312,
     "h": 7.9119049654841955,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11853975406441,
     "lon": -105.04466550882931,
     "w": 25.43995571322739,
     "d": 35.671400857158005,
     "h": 6.628209677857374,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11979386188416,
     "lon": -105.05214590863153,
     "w": 27.750814677216113,
     "d": 17.477860897779465,
     "h": 5.603180601224173,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.12014859053525,
     "lon": -105.05647052088601,
     "w": 33.73705906048417,
     "d": 26.709786153398454,
     "h": 5.034207104004132,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11503382007191,
     "lon": -105.04937728872633,
     "w": 15.786262567155063,
     "d": 20.42857493646443,
     "h": 6.060035505568304,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11418687435368,
     "lon": -105.04396314649638,
     "w": 17.422958990558982,
     "d": 17.091774062253535,
     "h": 5.019271127276594,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11669921486437,
     "lon": -105.05711890272613,
     "w": 17.41601807344705,
     "d": 19.24447437003255,
     "h": 8.186765660470119,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11884952981913,
     "lon": -105.05792055639877,
     "w": 25.96480344980955,
     "d": 14.293558607809246,
     "h": 5.000000206259551,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11639950567583,
     "lon": -105.04936251207828,
     "w": 24.86486568953842,
     "d": 29.283209120854735,
     "h": 6.196791544861626,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11714220833512,
     "lon": -105.04071069415377,
     "w": 14.028792241588235,
     "d": 27.530466695316136,
     "h": 6.207061446707468,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.12075653293476,
     "lon": -105.05225761335866,
     "w": 25.48608131054789,
     "d": 35.4993004873395,
     "h": 5.035087190474713,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11603644376748,
     "lon": -105.05752691672762,
     "w": 30.28511629626155,
     "d": 27.522682293318212,
     "h": 6.87112820936597,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11914274114747,
     "lon": -105.049213237291,
     "w": 34.00335270445794,
     "d": 18.48144125379622,
     "h": 5.873079722103059,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11648578102137,
     "lon": -105.05651433353677,
     "w": 19.74323141388595,
     "d": 22.786178135313094,
     "h": 8.951357112951557,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11694211654792,
     "lon": -105.04752393616624,
     "w": 17.22810281533748,
     "d": 25.152454491704702,
     "h": 10.765581443808646,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11952434511717,
     "lon": -105.06237608306813,
     "w": 17.71170476078987,
     "d": 26.47082759719342,
     "h": 5.006583716693421,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11942484587311,
     "lon": -105.05972611562217,
     "w": 18.00075105484575,
     "d": 18.472243083640933,
     "h": 5.189143213960933,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.11359271542636,
     "lon": -105.05061461968174,
     "w": 32.043278651311994,
     "d": 21.505950656719506,
     "h": 5.968190272217577,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.1144202744536,
     "lon": -105.06092092094495,
     "w": 23.65522898826748,
     "d": 18.519218251109123,
     "h": 5.914316202286669,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.23078116466904,
     "lon": -76.539874195189,
     "w": 25.923452395945787,
     "d": 15.958079091273248,
     "h": 5.848154595079427,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.23418741061072,
     "lon": -76.53771528739003,
     "w": 31.763098071329296,
     "d": 14.142101617529988,
     "h": 5.82985902139322,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.22873183651693,
     "lon": -76.53521588055291,
     "w": 20.33978924714029,
     "d": 22.306507320143282,
     "h": 10.422857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.23260980533476,
     "lon": -76.54382621932439,
     "w": 17.526898344047368,
     "d": 28.22165158763528,
     "h": 6.58172150149378,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.23226230018986,
     "lon": -76.54419739412884,
     "w": 25.77931172400713,
     "d": 17.04922654759139,
     "h": 5.000021114842721,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.22879387469806,
     "lon": -76.54072581287406,
     "w": 26.21188823785633,
     "d": 26.71077107451856,
     "h": 5.004551383766356,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.23148882449001,
     "lon": -76.53982152118272,
     "w": 20.892754847183824,
     "d": 21.915121112950146,
     "h": 5.498961661136187,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.23075318304059,
     "lon": -76.53503297276146,
     "w": 21.681116902269423,
     "d": 28.28160985559225,
     "h": 5.014378406277298,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.22834725843883,
     "lon": -76.54141931442838,
     "w": 34.08710306510329,
     "d": 18.227837204001844,
     "h": 10.422857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.22905485849145,
     "lon": -76.53281956264397,
     "w": 33.680801707319915,
     "d": 33.84968108870089,
     "h": 10.422857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.23237053750283,
     "lon": -76.53214834077,
     "w": 22.51174290291965,
     "d": 20.892515339888632,
     "h": 10.422857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.340639729421625,
     "lon": -90.70920021285275,
     "w": 17.261264828033745,
     "d": 33.717667769640684,
     "h": 5.632094166546088,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.340579385202254,
     "lon": -90.70488222553311,
     "w": 31.938719615340233,
     "d": 29.30860927980393,
     "h": 5.006038034985246,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.34081213182917,
     "lon": -90.7069862600264,
     "w": 20.863214067183435,
     "d": 18.835501162335277,
     "h": 5.383888268431571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.34190200995863,
     "lon": -90.7000479532008,
     "w": 32.85399237461388,
     "d": 24.50029526371509,
     "h": 5.079358653568919,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.34260350677514,
     "lon": -90.70561853907061,
     "w": 22.399934322573245,
     "d": 15.958449482917786,
     "h": 7.610965316649436,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.34132183377679,
     "lon": -90.70940143032352,
     "w": 28.92423877492547,
     "d": 20.15050674136728,
     "h": 5.042131671177154,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.34188075964822,
     "lon": -90.71019653897878,
     "w": 16.37298735510558,
     "d": 32.55136136896908,
     "h": 5.0003965447772245,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 63.339909030309364,
     "lon": -90.70708269027391,
     "w": 22.132665684446692,
     "d": 35.275410995818675,
     "h": 9.567142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.46851744866261,
     "lon": -68.57581827588842,
     "w": 18.922298763878644,
     "d": 16.384864915162325,
     "h": 7.4222329155229705,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.466602308119,
     "lon": -68.5859243204361,
     "w": 30.537439726293087,
     "d": 21.23317531775683,
     "h": 5.016255956599003,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.46466149375242,
     "lon": -68.58722449137132,
     "w": 30.98104232456535,
     "d": 31.148229306563735,
     "h": 10.687142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.4666475067714,
     "lon": -68.58469205713239,
     "w": 24.047756919637322,
     "d": 22.874151636846364,
     "h": 6.334019603608207,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.46819598133928,
     "lon": -68.58111024994776,
     "w": 31.631513097323477,
     "d": 17.313752330839634,
     "h": 5.0123137108039515,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.46673460581097,
     "lon": -68.58510234878229,
     "w": 29.085227262228727,
     "d": 14.159139766357839,
     "h": 9.005222630803884,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.46639416507699,
     "lon": -68.57480288394868,
     "w": 25.590211960487068,
     "d": 33.17894330061972,
     "h": 7.499664429942429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.46621186720348,
     "lon": -68.58918261482147,
     "w": 24.75215628556907,
     "d": 21.74817066732794,
     "h": 8.956182451285999,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.47007798360382,
     "lon": -68.58231955966002,
     "w": 15.738645476289093,
     "d": 20.735427167266607,
     "h": 5.140266331010708,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.46960439318669,
     "lon": -68.58612015671454,
     "w": 17.4134618639946,
     "d": 21.14428238850087,
     "h": 6.653766420301617,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.46331032781399,
     "lon": -68.58075031963331,
     "w": 17.010876244865358,
     "d": 29.017401857301593,
     "h": 5.031984834053987,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.46506890035282,
     "lon": -68.57561409609987,
     "w": 29.665370808914304,
     "d": 34.215042588301,
     "h": 10.687142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 70.47047912255252,
     "lon": -68.5814597587246,
     "w": 32.99964015278965,
     "d": 26.117637112736702,
     "h": 6.770007214592667,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13643905414995,
     "lon": -83.16410410957532,
     "w": 35.76169602945447,
     "d": 21.5591027950868,
     "h": 5.685537267188296,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13526149301615,
     "lon": -83.16127573757488,
     "w": 26.599878172390163,
     "d": 32.37540936656296,
     "h": 5.003322586828038,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13726054327977,
     "lon": -83.15854498775269,
     "w": 26.947401290759444,
     "d": 21.48585081193596,
     "h": 5.951359537939479,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13720223663262,
     "lon": -83.17006595189835,
     "w": 20.121811618097126,
     "d": 27.588423434644938,
     "h": 10.478571428571428,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13676940575336,
     "lon": -83.16409866233802,
     "w": 31.059316851198673,
     "d": 16.583258922211826,
     "h": 5.632559309914334,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13781959017656,
     "lon": -83.15796549955854,
     "w": 27.825221016071737,
     "d": 14.729678055271506,
     "h": 6.123636134893383,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13541417930847,
     "lon": -83.1649936146339,
     "w": 17.44527550972998,
     "d": 34.21230680216104,
     "h": 5.037059203486489,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13362804971594,
     "lon": -83.16837119956327,
     "w": 26.0023699933663,
     "d": 29.810388557612896,
     "h": 10.478571428571428,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13721037862122,
     "lon": -83.1646639875555,
     "w": 22.975594844669104,
     "d": 24.035889296792448,
     "h": 6.6295452580821586,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.14008821948929,
     "lon": -83.16371086594651,
     "w": 15.819046842865646,
     "d": 24.471486190333962,
     "h": 10.478571428571428,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 64.13990081632747,
     "lon": -83.16237208419103,
     "w": 27.924737675115466,
     "d": 17.115900465287268,
     "h": 10.478571428571428,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63588116254421,
     "lon": -95.85128800882386,
     "w": 23.361477670259774,
     "d": 26.858869891613722,
     "h": 5.836926186603994,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63154209146735,
     "lon": -95.84864028040549,
     "w": 26.036139026284218,
     "d": 16.444216552190483,
     "h": 5.0656404688963805,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63794286424866,
     "lon": -95.85034178542831,
     "w": 24.98139627929777,
     "d": 33.59149253182113,
     "h": 10.891428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63812483955272,
     "lon": -95.85107639379088,
     "w": 35.39959412999451,
     "d": 21.2615817906335,
     "h": 10.891428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63721309512127,
     "lon": -95.84282517891391,
     "w": 17.332337201572955,
     "d": 31.416519910097122,
     "h": 9.586062132734481,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63279981320488,
     "lon": -95.84037197113383,
     "w": 24.118258241564035,
     "d": 24.41293219383806,
     "h": 5.277001965857516,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63512114302299,
     "lon": -95.84641689650374,
     "w": 19.697249527089298,
     "d": 33.71220703609288,
     "h": 10.891428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.6333229511556,
     "lon": -95.84590006445673,
     "w": 27.371215304359794,
     "d": 28.538473741151392,
     "h": 9.000335237982588,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63441424453484,
     "lon": -95.84967563193332,
     "w": 18.570810441859066,
     "d": 32.59679247811437,
     "h": 9.782267058214384,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63479101771817,
     "lon": -95.83900115998566,
     "w": 18.63772874325514,
     "d": 22.35686261486262,
     "h": 7.317676409810688,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63173416435737,
     "lon": -95.85127875893444,
     "w": 34.229348628781736,
     "d": 34.280617808923125,
     "h": 7.207495829684371,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63540088468983,
     "lon": -95.84963589261959,
     "w": 15.79069391824305,
     "d": 33.91011639405042,
     "h": 5.55623919348534,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63847257521381,
     "lon": -95.8474646224475,
     "w": 31.447068938054144,
     "d": 35.70883543044329,
     "h": 6.775849823498412,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.63752774245614,
     "lon": -95.84229368372469,
     "w": 28.73946801945567,
     "d": 16.65941636171192,
     "h": 10.891428571428571,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 76.42074960501576,
     "lon": -82.89711452230061,
     "w": 24.8493009833619,
     "d": 22.733474308624864,
     "h": 9.205714285714286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 76.41975769636325,
     "lon": -82.89812579848417,
     "w": 31.556159434840083,
     "d": 29.996742331422865,
     "h": 5.003901661714087,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 76.42168953783046,
     "lon": -82.90301246555867,
     "w": 20.881775570102036,
     "d": 18.276289399713278,
     "h": 5.013674919269207,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 76.42271953723998,
     "lon": -82.8929423361132,
     "w": 20.80461487174034,
     "d": 19.31931264977902,
     "h": 5.017648077232663,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 76.42087815940054,
     "lon": -82.90349164689331,
     "w": 30.26946411188692,
     "d": 23.447726799175143,
     "h": 5.55138033823792,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 76.42001124980895,
     "lon": -82.88385297971189,
     "w": 27.357748763635755,
     "d": 33.55208328086883,
     "h": 5.02062425776741,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 76.41983424348491,
     "lon": -82.8947813883621,
     "w": 30.3892974415794,
     "d": 21.622492894530296,
     "h": 9.205714285714286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 76.42163554010776,
     "lon": -82.89047134691027,
     "w": 19.586515743285418,
     "d": 19.148091129027307,
     "h": 5.742917131234281,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.77410786599218,
     "lon": -81.23502341726679,
     "w": 15.438111673109233,
     "d": 29.288622053340077,
     "h": 9.182224032353341,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.77635958516478,
     "lon": -81.25156819565436,
     "w": 23.68273321352899,
     "d": 18.397208006121218,
     "h": 10.152857142857142,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.77617265123172,
     "lon": -81.24178435703296,
     "w": 18.890450020320714,
     "d": 14.334593627601862,
     "h": 5.388519280763154,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.77927131840518,
     "lon": -81.240517833433,
     "w": 26.288117296993732,
     "d": 29.580902899615467,
     "h": 6.48323211921601,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.77729130856694,
     "lon": -81.24824707737926,
     "w": 16.7603807291016,
     "d": 30.567955305799842,
     "h": 6.303239302088299,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.7764078048117,
     "lon": -81.23943316461536,
     "w": 29.79330169595778,
     "d": 26.373891447670758,
     "h": 5.474390975587343,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.77360373153562,
     "lon": -81.24597716929709,
     "w": 28.857272529043257,
     "d": 32.91906609386206,
     "h": 10.152857142857142,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.77768918866418,
     "lon": -81.2345152751548,
     "w": 17.89326524361968,
     "d": 17.163082777522504,
     "h": 5.142820522870808,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.3719576047418,
     "lon": -81.79630759871763,
     "w": 29.80750026088208,
     "d": 25.224978456273675,
     "h": 5.000007124355597,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37622916014767,
     "lon": -81.78791722694424,
     "w": 30.489500178024173,
     "d": 34.88001511339098,
     "h": 7.882743339716917,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37727993369623,
     "lon": -81.79349393559785,
     "w": 33.35233458597213,
     "d": 15.961135398596525,
     "h": 5.412006113181395,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.3757733519446,
     "lon": -81.80248406843934,
     "w": 27.06440941989422,
     "d": 31.775002810172737,
     "h": 5.0941985546906,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37906476923335,
     "lon": -81.78927954247418,
     "w": 15.576800934039056,
     "d": 15.042464522644877,
     "h": 6.237452129833446,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37680405547417,
     "lon": -81.7961913586277,
     "w": 32.46982738561928,
     "d": 28.54949871916324,
     "h": 5.306771168548548,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37924347018595,
     "lon": -81.79412535584653,
     "w": 30.525074095465243,
     "d": 35.100607335567474,
     "h": 5.235583915981836,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37368682010654,
     "lon": -81.78914209028689,
     "w": 26.919215116649866,
     "d": 34.65770704206079,
     "h": 5.161038036878587,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37534151012979,
     "lon": -81.79636100533128,
     "w": 16.36500611435622,
     "d": 25.710428344085813,
     "h": 9.55712828106606,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37444654028039,
     "lon": -81.81012919775164,
     "w": 21.101986756548285,
     "d": 29.63926307950169,
     "h": 6.404599480995609,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37872586281233,
     "lon": -81.80906025897153,
     "w": 19.127666388638318,
     "d": 31.136604715138674,
     "h": 11.927142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37442959107555,
     "lon": -81.80686615552128,
     "w": 15.998580656945705,
     "d": 31.301827530376613,
     "h": 5.755431463593004,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37337323168742,
     "lon": -81.79101951282495,
     "w": 31.317304133437574,
     "d": 23.550003534182906,
     "h": 5.062484747236145,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37663510306156,
     "lon": -81.7956414869359,
     "w": 19.41629464365542,
     "d": 28.685724248178303,
     "h": 11.927142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37816974899941,
     "lon": -81.7878626046756,
     "w": 27.61292461398989,
     "d": 22.573709942400455,
     "h": 11.927142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.3734947974462,
     "lon": -81.805706118401,
     "w": 27.73856122419238,
     "d": 27.262281610630453,
     "h": 11.432583216242083,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37912718825729,
     "lon": -81.78979127929233,
     "w": 16.714701804332435,
     "d": 30.709975684061646,
     "h": 11.927142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37436952876696,
     "lon": -81.80870329309384,
     "w": 34.134244767948985,
     "d": 31.99331890884787,
     "h": 6.030259228962176,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37158522417629,
     "lon": -81.79555391667992,
     "w": 28.376731378026307,
     "d": 26.922013845294714,
     "h": 11.927142857142858,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37259671638391,
     "lon": -81.80303098460612,
     "w": 19.7586989402771,
     "d": 17.961250412277877,
     "h": 5.510066735731292,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.3720917733962,
     "lon": -81.79967039638818,
     "w": 35.06215918716043,
     "d": 25.648471815511584,
     "h": 5.257949978107957,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.37474268566325,
     "lon": -81.80186810243946,
     "w": 14.544728921726346,
     "d": 35.51756101567298,
     "h": 5.007017994800265,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53536996525341,
     "lon": -89.83311776849303,
     "w": 19.70750163588673,
     "d": 24.063570752739906,
     "h": 5.08388655518964,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53522168615545,
     "lon": -89.82936856472529,
     "w": 27.27925919368863,
     "d": 14.541938624344766,
     "h": 5.390936588967386,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53364570816856,
     "lon": -89.81439965225607,
     "w": 16.040005604736507,
     "d": 18.712306084111333,
     "h": 6.8892173044121625,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53249015188614,
     "lon": -89.83353410099124,
     "w": 27.040413921698928,
     "d": 31.705129683949053,
     "h": 5.329070682359722,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53429471608885,
     "lon": -89.82000811811501,
     "w": 19.00517683196813,
     "d": 15.997759822756052,
     "h": 10.475714285714286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53714927928647,
     "lon": -89.82966748789588,
     "w": 29.979873217642307,
     "d": 30.83561551105231,
     "h": 5.119557240281485,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53408433135165,
     "lon": -89.81652489368601,
     "w": 33.38113690819591,
     "d": 21.626481732353568,
     "h": 5.00037055296189,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53299565232018,
     "lon": -89.82034808487202,
     "w": 23.12677481211722,
     "d": 34.853488330729306,
     "h": 6.2267601577689415,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53123122492649,
     "lon": -89.8236673079678,
     "w": 29.83225029055029,
     "d": 28.278052620589733,
     "h": 6.06849029550113,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53312133037602,
     "lon": -89.82409121994917,
     "w": 26.612086918205023,
     "d": 33.504437177442014,
     "h": 6.794313367433373,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 68.53460547705009,
     "lon": -89.8196373210221,
     "w": 32.736493992619216,
     "d": 14.706349292770028,
     "h": 6.66589928185561,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.8259389619387,
     "lon": -115.09810189149951,
     "w": 19.71628431789577,
     "d": 33.552535065449774,
     "h": 5.032148764098436,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82772624065426,
     "lon": -115.10277577271826,
     "w": 34.359323856420815,
     "d": 19.452686946839094,
     "h": 5.0027197960082574,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82462927213463,
     "lon": -115.1025931669003,
     "w": 30.678315952420235,
     "d": 22.422550085000694,
     "h": 5.000000023122856,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82734353037343,
     "lon": -115.10422428849087,
     "w": 24.591322562657297,
     "d": 26.604921041056514,
     "h": 6.030171528651962,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82864299860049,
     "lon": -115.0926761822237,
     "w": 25.520258547738194,
     "d": 31.770784330554307,
     "h": 5.130145355593283,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82751701230717,
     "lon": -115.08962940486288,
     "w": 29.76769578550011,
     "d": 27.821746915578842,
     "h": 5.698358538319424,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82758034791102,
     "lon": -115.09975215000318,
     "w": 19.489707056432962,
     "d": 23.357975817285478,
     "h": 11.054285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82337402131081,
     "lon": -115.09170932804581,
     "w": 29.294714148156345,
     "d": 34.40784169919789,
     "h": 5.001218612517913,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.8251195612354,
     "lon": -115.10492627459718,
     "w": 26.350858947262168,
     "d": 21.148579792119563,
     "h": 5.263362660272678,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82368410720386,
     "lon": -115.08525504165375,
     "w": 28.171479885466397,
     "d": 15.823149282485247,
     "h": 10.194766985506185,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.8284841155986,
     "lon": -115.09733247494951,
     "w": 33.91540562361479,
     "d": 28.01777709554881,
     "h": 5.074024818817609,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82276272734029,
     "lon": -115.08795878734632,
     "w": 18.264928369782865,
     "d": 18.888515388593078,
     "h": 11.054285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82374882964737,
     "lon": -115.08595241023099,
     "w": 23.14575050212443,
     "d": 24.060838480480015,
     "h": 5.069434715080105,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82458326256189,
     "lon": -115.09694535415187,
     "w": 16.621755906380713,
     "d": 27.36003602296114,
     "h": 11.054285714285715,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.82326026403362,
     "lon": -115.08553590050728,
     "w": 21.135729532688856,
     "d": 15.519005044363439,
     "h": 9.084127028322794,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.5202733552937,
     "lon": -86.2497140491521,
     "w": 18.432996454648674,
     "d": 14.73588883318007,
     "h": 5.004524249460344,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.52185754353488,
     "lon": -86.24657545257242,
     "w": 17.527916191145778,
     "d": 28.01182618085295,
     "h": 6.043098264945164,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.52138565394145,
     "lon": -86.25134268942998,
     "w": 16.755251181311905,
     "d": 30.382073160260916,
     "h": 10.84142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.5245630460458,
     "lon": -86.24447849760746,
     "w": 35.711749225854874,
     "d": 24.347927707247436,
     "h": 5.902799998915228,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.52122580056371,
     "lon": -86.23699019267556,
     "w": 29.9871060019359,
     "d": 28.567390812560916,
     "h": 10.84142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.5183596065604,
     "lon": -86.24785631815078,
     "w": 26.713127689436078,
     "d": 16.924464073963463,
     "h": 10.84142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.5216497772918,
     "lon": -86.24380410029497,
     "w": 20.650053516961634,
     "d": 16.033155843615532,
     "h": 5.012958430523297,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.52071121413424,
     "lon": -86.243464417068,
     "w": 17.28377403691411,
     "d": 34.87003981228918,
     "h": 5.0304045239184285,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.52126344339146,
     "lon": -86.2394302381487,
     "w": 34.480266998521984,
     "d": 16.53952786512673,
     "h": 10.84142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.52285751579966,
     "lon": -86.25042486723999,
     "w": 22.577572321519256,
     "d": 29.886666626669466,
     "h": 7.251742324345388,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.51996994528345,
     "lon": -86.23514377945561,
     "w": 30.450855334289372,
     "d": 34.67801967635751,
     "h": 5.105012817062498,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.52004837067763,
     "lon": -86.24852087775616,
     "w": 24.211244769394398,
     "d": 27.453353787772357,
     "h": 5.0000426075154865,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.52107375043114,
     "lon": -86.23994520417625,
     "w": 29.36375908460468,
     "d": 14.368636241182685,
     "h": 10.005320561327945,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.521808479947,
     "lon": -86.23754067420307,
     "w": 30.6981362644583,
     "d": 34.91721073258668,
     "h": 6.446548061419913,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14414593607847,
     "lon": -65.70609051440377,
     "w": 22.326229059137404,
     "d": 14.120258294045925,
     "h": 5.295645369667506,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14993179083885,
     "lon": -65.71127587828232,
     "w": 31.46653252467513,
     "d": 20.267472027800977,
     "h": 5.078052116727173,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14604813288088,
     "lon": -65.70273929332988,
     "w": 14.008860069327056,
     "d": 17.574290106073022,
     "h": 6.342464068536475,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14859644136801,
     "lon": -65.70362583783621,
     "w": 20.177844000980258,
     "d": 32.313636102713645,
     "h": 7.654446014779831,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14558796465171,
     "lon": -65.71929607201054,
     "w": 18.320433762855828,
     "d": 30.32424719259143,
     "h": 8.60898492045489,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.15034158739145,
     "lon": -65.71775019275779,
     "w": 18.095143780112267,
     "d": 33.820940407924354,
     "h": 5.055889853947008,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14821970904296,
     "lon": -65.71806311271942,
     "w": 17.27935569640249,
     "d": 34.75786599330604,
     "h": 11.14857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14646495183138,
     "lon": -65.71664369421242,
     "w": 18.068954022601247,
     "d": 21.144676906056702,
     "h": 5.106727926742554,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.1443661020486,
     "lon": -65.70713476968145,
     "w": 20.662253052927554,
     "d": 17.953473806381226,
     "h": 11.14857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.1451004047215,
     "lon": -65.71858011686855,
     "w": 24.554831717163324,
     "d": 28.299383050762117,
     "h": 6.2099356218612485,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14795680487816,
     "lon": -65.70388513390427,
     "w": 25.717330659739673,
     "d": 21.728763507679105,
     "h": 5.003925846302738,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.15040345079089,
     "lon": -65.70848614460212,
     "w": 35.20621078275144,
     "d": 23.449724660255015,
     "h": 5.011104766535895,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14653072348605,
     "lon": -65.71321587035467,
     "w": 14.093364213593304,
     "d": 31.037773836404085,
     "h": 6.0071149484663335,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14915564620306,
     "lon": -65.70551044142094,
     "w": 25.246113799512386,
     "d": 24.766918341629207,
     "h": 5.494952575717534,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.14786388646546,
     "lon": -65.71468847604199,
     "w": 34.40474086906761,
     "d": 31.29078227840364,
     "h": 11.14857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 66.15040934819963,
     "lon": -65.7177789705519,
     "w": 17.26275289990008,
     "d": 19.707822372205555,
     "h": 5.003762354104709,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.69730222506689,
     "lon": -77.96025420080514,
     "w": 32.778738596476614,
     "d": 19.08197382837534,
     "h": 5.7108519669363025,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70104850562981,
     "lon": -77.96522967596846,
     "w": 22.546695601195097,
     "d": 16.29335619416088,
     "h": 11.221428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70247404987929,
     "lon": -77.95787204312228,
     "w": 35.563266965560615,
     "d": 22.501155162230134,
     "h": 8.142113291305229,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.69621439274302,
     "lon": -77.96132127294756,
     "w": 23.84117761068046,
     "d": 34.13868992868811,
     "h": 9.397727571515068,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70293300539626,
     "lon": -77.94976229735141,
     "w": 35.36157326120883,
     "d": 30.928440000861883,
     "h": 11.221428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.69743416666088,
     "lon": -77.96461154517169,
     "w": 31.662300884723663,
     "d": 34.0696765659377,
     "h": 5.393508784604589,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70026912335227,
     "lon": -77.9726606883745,
     "w": 34.95494908746332,
     "d": 16.21473769657314,
     "h": 5.383483882048177,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70146469357219,
     "lon": -77.94936893506102,
     "w": 35.41226147301495,
     "d": 25.398280736990273,
     "h": 5.477309765586745,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70087215438286,
     "lon": -77.9522820135865,
     "w": 24.725253866054118,
     "d": 31.686033323407173,
     "h": 7.921283925453854,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.7006255070787,
     "lon": -77.96038775922565,
     "w": 32.606407929211855,
     "d": 18.574289224110544,
     "h": 5.01241006970543,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70063695716638,
     "lon": -77.96429759995235,
     "w": 21.146102885715663,
     "d": 18.725853802636266,
     "h": 10.521108167696987,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.69972573469289,
     "lon": -77.9567285133538,
     "w": 30.913837319239974,
     "d": 19.231369615532458,
     "h": 9.58792196974258,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70056418160831,
     "lon": -77.94656252298186,
     "w": 24.024848808534443,
     "d": 25.03797084465623,
     "h": 6.3390582185793605,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70225283803846,
     "lon": -77.96803179370174,
     "w": 20.621392108500004,
     "d": 14.852574761025608,
     "h": 5.034496201859939,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.69980028437968,
     "lon": -77.9704084760307,
     "w": 21.6970167895779,
     "d": 26.320297738537192,
     "h": 5.249025896290487,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.69966502044832,
     "lon": -77.96251788470302,
     "w": 21.82232745923102,
     "d": 28.643671934492886,
     "h": 11.221428571428572,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 72.70074102903301,
     "lon": -77.95058747182951,
     "w": 15.550634616054595,
     "d": 18.241093270480633,
     "h": 9.598298925123585,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.55745884952425,
     "lon": -64.0353572093468,
     "w": 33.353574719280005,
     "d": 33.97220685984939,
     "h": 5.004977524205677,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.55513912995504,
     "lon": -64.02580189261406,
     "w": 17.3399305222556,
     "d": 16.549992302432656,
     "h": 5.017073817418575,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.55698556128152,
     "lon": -64.03199681229162,
     "w": 25.509433133527637,
     "d": 22.155994006432593,
     "h": 5.031036040959868,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.55393989237866,
     "lon": -64.03393018322126,
     "w": 25.98615258652717,
     "d": 16.12903879210353,
     "h": 5.393441968178565,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.55532203422311,
     "lon": -64.03698737271529,
     "w": 22.094678059220314,
     "d": 33.71675581019372,
     "h": 5.000010651620072,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.56004307580343,
     "lon": -64.03466445843495,
     "w": 24.207794866524637,
     "d": 19.04280328564346,
     "h": 6.250960432317912,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.55932959681222,
     "lon": -64.03712393413669,
     "w": 15.69648021645844,
     "d": 35.702914726920426,
     "h": 5.059445713584551,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 67.55790214367589,
     "lon": -64.0324325278556,
     "w": 24.623296678997576,
     "d": 21.431823164224625,
     "h": 5.0713126296020405,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.805335110280446,
     "lon": -92.09357069100693,
     "w": 17.402186755090952,
     "d": 20.58007327374071,
     "h": 5.270464074278099,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80988843625655,
     "lon": -92.07554286071982,
     "w": 27.176312680356205,
     "d": 17.660010175779462,
     "h": 5.233392939260333,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80691947399541,
     "lon": -92.0791918508639,
     "w": 30.818921169266105,
     "d": 28.738498465158045,
     "h": 13.25,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80850608079507,
     "lon": -92.08491062320601,
     "w": 16.09693265426904,
     "d": 29.72432603314519,
     "h": 13.25,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80951937878407,
     "lon": -92.07812628265005,
     "w": 16.4111153408885,
     "d": 22.12395829986781,
     "h": 5.000000056978733,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80562020025728,
     "lon": -92.08199443614285,
     "w": 30.381761162541807,
     "d": 18.813933109864593,
     "h": 5.003414102729223,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80715517562674,
     "lon": -92.07705395202309,
     "w": 16.11349324323237,
     "d": 20.111539204604924,
     "h": 9.230490629589344,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80649748132897,
     "lon": -92.08788330975328,
     "w": 16.201548465527594,
     "d": 18.316183514893055,
     "h": 5.690498655182429,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80940527439252,
     "lon": -92.07985502995106,
     "w": 20.149682085961103,
     "d": 19.76160459127277,
     "h": 12.967778259383483,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.811093206651215,
     "lon": -92.0848277214273,
     "w": 17.97709536831826,
     "d": 15.758216077461839,
     "h": 5.000830263494478,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.807065715167106,
     "lon": -92.08304251714705,
     "w": 20.240532932803035,
     "d": 16.272835933603346,
     "h": 12.844367142109801,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.809925088950266,
     "lon": -92.08015087243206,
     "w": 28.352435898967087,
     "d": 27.395587023347616,
     "h": 7.800721108561055,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.810595623774,
     "lon": -92.09271363059854,
     "w": 22.17138907313347,
     "d": 31.029329019598663,
     "h": 9.212082980253687,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.813422974723856,
     "lon": -92.08711091690043,
     "w": 25.188832974992692,
     "d": 29.66326637379825,
     "h": 5.254278911481665,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.81348013592913,
     "lon": -92.09137081411963,
     "w": 14.253946678712964,
     "d": 25.37699928600341,
     "h": 6.92995464040661,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.810050596110784,
     "lon": -92.07749610085423,
     "w": 17.25390346441418,
     "d": 24.73948834836483,
     "h": 6.36584472878365,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.806015676198754,
     "lon": -92.0771082582022,
     "w": 24.816008526831865,
     "d": 35.40908139105886,
     "h": 9.368540691019483,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.808666371438655,
     "lon": -92.08245822414702,
     "w": 24.737220297567546,
     "d": 23.289350302889943,
     "h": 5.02657359766035,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80701195298878,
     "lon": -92.08283705350854,
     "w": 19.731337821111083,
     "d": 21.841289431788027,
     "h": 9.734102497404862,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.81138086998147,
     "lon": -92.08065044929118,
     "w": 19.337020535953343,
     "d": 26.302710983902216,
     "h": 10.673888467621328,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80990588154872,
     "lon": -92.08665418886811,
     "w": 16.411975391209126,
     "d": 20.76423546206206,
     "h": 7.57974531913988,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80977490248022,
     "lon": -92.09395588379189,
     "w": 26.682179554365575,
     "d": 22.06984513066709,
     "h": 13.25,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80718296443629,
     "lon": -92.08678894834554,
     "w": 33.87678980268538,
     "d": 22.92398521769792,
     "h": 6.3068895293671705,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.808183763818775,
     "lon": -92.09505525132114,
     "w": 34.52939274255186,
     "d": 31.998467706143856,
     "h": 10.500056133924476,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.81231742165468,
     "lon": -92.08422986816743,
     "w": 29.732686158269644,
     "d": 20.451161204837263,
     "h": 5.668943754246348,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.808076283371236,
     "lon": -92.09181675961726,
     "w": 30.757537382654846,
     "d": 18.41714728809893,
     "h": 5.000107880309065,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80882034682171,
     "lon": -92.080811596575,
     "w": 20.408805621787906,
     "d": 31.88478455785662,
     "h": 11.396561552578813,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.811122355288155,
     "lon": -92.0899587028053,
     "w": 14.919468608684838,
     "d": 28.982784401625395,
     "h": 5.250542401429943,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.80896864318316,
     "lon": -92.08400853753743,
     "w": 17.019203945994377,
     "d": 22.169078323058784,
     "h": 7.073615222352581,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.813642795864524,
     "lon": -92.08171628499682,
     "w": 31.256034604273736,
     "d": 16.063736824318767,
     "h": 5.101239590876018,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.813998510864,
     "lon": -92.08072761506838,
     "w": 26.045903535559773,
     "d": 31.289736074395478,
     "h": 7.0617228220973995,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.804136682710386,
     "lon": -92.08853210716879,
     "w": 34.87787744496018,
     "d": 17.75533014535904,
     "h": 5.112441498057393,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.805132526552235,
     "lon": -92.08087440443498,
     "w": 35.881869826465845,
     "d": 14.610691017471254,
     "h": 13.25,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 74.69476687510469,
     "lon": -94.8258831892336,
     "w": 21.52761724125594,
     "d": 32.25089810974896,
     "h": 5.7209061903369465,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 74.69396660913053,
     "lon": -94.82916343603016,
     "w": 31.40236901305616,
     "d": 23.023201988078654,
     "h": 6.763927626541275,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 74.6938420984628,
     "lon": -94.82748576598019,
     "w": 34.1982984887436,
     "d": 27.38915352895856,
     "h": 5.3324289359337405,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 74.69912157480785,
     "lon": -94.8204815676278,
     "w": 19.39332040399313,
     "d": 30.976104001514614,
     "h": 9.26142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 74.69446681756243,
     "lon": -94.83298213402378,
     "w": 22.153508781455457,
     "d": 18.577596789225936,
     "h": 5.337599846177591,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 74.69490563157188,
     "lon": -94.83228433770807,
     "w": 14.1066629383713,
     "d": 34.56935225892812,
     "h": 7.777873844647882,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 74.6938824086806,
     "lon": -94.83070696804944,
     "w": 32.82036129478365,
     "d": 31.201825238764286,
     "h": 7.022980853480053,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 74.69907378453141,
     "lon": -94.82716741547232,
     "w": 20.685411643236876,
     "d": 15.412519766949117,
     "h": 5.451591334991383,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.5427707923056,
     "lon": -79.21904700989288,
     "w": 35.85856369417161,
     "d": 24.322012985125184,
     "h": 5.000000156012823,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.53931258941584,
     "lon": -79.21990841238436,
     "w": 30.9549860637635,
     "d": 22.125689976848662,
     "h": 5.366875045511693,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.544472761295836,
     "lon": -79.22551939358586,
     "w": 32.69707737583667,
     "d": 15.180486883968115,
     "h": 8.279192194396968,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.54389843753676,
     "lon": -79.22603088172137,
     "w": 29.36254894733429,
     "d": 31.44221709948033,
     "h": 10.442857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.54346164328399,
     "lon": -79.23139343691425,
     "w": 19.22440219577402,
     "d": 35.048230750486255,
     "h": 5.77638555899158,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.54391089543306,
     "lon": -79.21980634305268,
     "w": 26.912499712780118,
     "d": 30.111108002252877,
     "h": 5.007766394652917,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.54310318844037,
     "lon": -79.21924867611479,
     "w": 21.36930309329182,
     "d": 22.473306074738503,
     "h": 10.442857142857143,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.54054029038356,
     "lon": -79.21931108162796,
     "w": 30.04392348602414,
     "d": 22.441310844384134,
     "h": 7.161311534623873,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.54001256445107,
     "lon": -79.22454652918724,
     "w": 16.265826265327632,
     "d": 30.31058377213776,
     "h": 6.112348131227137,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.54171109602565,
     "lon": -79.22661865845515,
     "w": 35.77470273338258,
     "d": 31.630976856686175,
     "h": 5.705161480923322,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 56.5410280275999,
     "lon": -79.22425228964437,
     "w": 18.80973379779607,
     "d": 30.25983775034547,
     "h": 5.061683856369988,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.53675679024941,
     "lon": -93.52227884068344,
     "w": 16.347154773771763,
     "d": 17.231792922131717,
     "h": 5.000000198136021,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.533510578358,
     "lon": -93.53046292236097,
     "w": 15.933016910217702,
     "d": 23.26815732382238,
     "h": 5.001007950986817,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.53667514874454,
     "lon": -93.5280821705079,
     "w": 18.30146470107138,
     "d": 29.46176386345178,
     "h": 8.262369050780396,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.53267488600464,
     "lon": -93.53452683782582,
     "w": 32.09892921987921,
     "d": 32.312791757285595,
     "h": 10.47,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.53432837366076,
     "lon": -93.5315550891318,
     "w": 14.625839497894049,
     "d": 34.849354594014585,
     "h": 5.826802115322657,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.5377408760809,
     "lon": -93.52655591647404,
     "w": 30.602012681774795,
     "d": 32.02194646932185,
     "h": 5.026846163641456,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.5349397321404,
     "lon": -93.5420174507802,
     "w": 24.636215372011065,
     "d": 18.117683538235724,
     "h": 6.872296954073118,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.53497565914184,
     "lon": -93.52231697990047,
     "w": 35.495870110578835,
     "d": 29.563706677407026,
     "h": 10.20249013342286,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.53899918767911,
     "lon": -93.52886422226851,
     "w": 28.773506596684456,
     "d": 31.549489977769554,
     "h": 6.277981348144879,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.53686182167564,
     "lon": -93.52407961911503,
     "w": 23.61596944089979,
     "d": 31.487170515581965,
     "h": 6.278693609864967,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 69.53561795116173,
     "lon": -93.53163085661977,
     "w": 14.822790386155248,
     "d": 34.56187922973186,
     "h": 5.035015978181995,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.172782682592164,
     "lon": -92.58015485422092,
     "w": 16.465546132065356,
     "d": 15.98502990603447,
     "h": 6.269111960560961,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.171588456340274,
     "lon": -92.57959437477342,
     "w": 26.406478587538004,
     "d": 24.114380813203752,
     "h": 5.014292343707695,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.16803224190477,
     "lon": -92.58019244846056,
     "w": 28.939701373688877,
     "d": 33.6132437158376,
     "h": 8.685836973343694,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.16974450783707,
     "lon": -92.58376310261833,
     "w": 24.232433220371604,
     "d": 30.12463601026684,
     "h": 5.002582732117359,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.17220655347643,
     "lon": -92.57620731082119,
     "w": 29.226074998266995,
     "d": 14.101103980094194,
     "h": 9.67142857142857,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.171500341285245,
     "lon": -92.58425364747673,
     "w": 31.738139145076275,
     "d": 28.52306247781962,
     "h": 9.263085684680565,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.17384927170743,
     "lon": -92.58308450783524,
     "w": 24.99000325705856,
     "d": 14.76390222273767,
     "h": 5.331926017506167,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.169276316812116,
     "lon": -92.57676450106933,
     "w": 29.713453391566873,
     "d": 33.191124816425145,
     "h": 5.026205324772575,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.84799963595182,
     "lon": -69.87153474269016,
     "w": 32.37785286549479,
     "d": 27.440559156239033,
     "h": 5.714385118734008,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.84540329286156,
     "lon": -69.86185663407514,
     "w": 27.457106929272413,
     "d": 14.047371252439916,
     "h": 5.7225891117263,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.84653927073129,
     "lon": -69.87348977005027,
     "w": 15.704253974370658,
     "d": 14.06998729147017,
     "h": 7.730438076137149,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.84331533961758,
     "lon": -69.86443833584326,
     "w": 27.276040909811854,
     "d": 27.221177839674056,
     "h": 8.434855494035231,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.84764637607166,
     "lon": -69.87231875893096,
     "w": 24.17723597306758,
     "d": 30.24261223897338,
     "h": 5.002744098627156,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.8453081872054,
     "lon": -69.86173202054158,
     "w": 16.921815663576126,
     "d": 17.836172836832702,
     "h": 5.000128527242714,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.84524428216486,
     "lon": -69.86597483567952,
     "w": 34.9098012810573,
     "d": 33.56738473288715,
     "h": 5.221242635551177,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    },
    {
     "lat": 62.84645702181233,
     "lon": -69.86813775295973,
     "w": 29.124736981466413,
     "d": 35.66359516698867,
     "h": 5.030318097937809,
     "color": "#e6ddcb",
     "wrap": "cluster-buildings"
    }
   ],
   "lines": [],
   "labels": [
    {
     "lat": 63.75,
     "lon": -68.522,
     "text": "Nunavut Legislative Assembly",
     "sub": "926 Federal Road, Iqaluit",
     "priority": 90,
     "lift": 58
    },
    {
     "lat": 63.748,
     "lon": -68.524,
     "text": "St Jude’s Anglican Cathedral (igloo church)",
     "sub": "Iqaluit",
     "priority": 90,
     "lift": 55
    },
    {
     "lat": 63.747,
     "lon": -68.518,
     "text": "Aqsarniit Hotel (Iqaluit)",
     "sub": "Iqaluit",
     "priority": 90,
     "lift": 65
    },
    {
     "lat": 62.81,
     "lon": -92.08,
     "text": "Inuksuk (Rankin Inlet)",
     "sub": "Rankin Inlet",
     "priority": 90,
     "lift": 48
    },
    {
     "lat": 66.533,
     "lon": -65.317,
     "text": "Mount Thor (world steepest cliff)",
     "sub": "Auyuittuq National Park",
     "priority": 90,
     "lift": 160
    },
    {
     "lat": 63.749,
     "lon": -68.52,
     "text": "Iqaluit",
     "sub": "7,429 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 79.61285714285714
    },
    {
     "lat": 73.036,
     "lon": -85.153,
     "text": "Arctic Bay",
     "sub": "994 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.42
    },
    {
     "lat": 61.108,
     "lon": -94.057,
     "text": "Arviat",
     "sub": "2,864 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 73.09142857142857
    },
    {
     "lat": 64.319,
     "lon": -96.018,
     "text": "Baker Lake",
     "sub": "2,061 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 71.94428571428571
    },
    {
     "lat": 69.117,
     "lon": -105.053,
     "text": "Cambridge Bay",
     "sub": "1,760 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 71.51428571428572
    },
    {
     "lat": 64.231,
     "lon": -76.538,
     "text": "Cape Dorset (Kinngait)",
     "sub": "996 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.42285714285714
    },
    {
     "lat": 63.341,
     "lon": -90.704,
     "text": "Chesterfield Inlet",
     "sub": "397 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.56714285714285
    },
    {
     "lat": 70.467,
     "lon": -68.583,
     "text": "Clyde River",
     "sub": "1,181 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.68714285714286
    },
    {
     "lat": 64.137,
     "lon": -83.164,
     "text": "Coral Harbour",
     "sub": "1,035 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.47857142857143
    },
    {
     "lat": 68.635,
     "lon": -95.849,
     "text": "Gjoa Haven",
     "sub": "1,324 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.89142857142858
    },
    {
     "lat": 76.42,
     "lon": -82.895,
     "text": "Grise Fiord",
     "sub": "144 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.2057142857143
    },
    {
     "lat": 68.776,
     "lon": -81.243,
     "text": "Hall Beach (Sanirajak)",
     "sub": "807 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.15285714285714
    },
    {
     "lat": 69.376,
     "lon": -81.799,
     "text": "Igloolik",
     "sub": "2,049 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 71.92714285714285
    },
    {
     "lat": 68.534,
     "lon": -89.825,
     "text": "Kugaaruk",
     "sub": "1,033 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.47571428571429
    },
    {
     "lat": 67.825,
     "lon": -115.095,
     "text": "Kugluktuk",
     "sub": "1,438 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 71.05428571428571
    },
    {
     "lat": 66.521,
     "lon": -86.242,
     "text": "Naujaat",
     "sub": "1,289 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.84142857142857
    },
    {
     "lat": 66.147,
     "lon": -65.713,
     "text": "Pangnirtung",
     "sub": "1,504 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 71.14857142857143
    },
    {
     "lat": 72.7,
     "lon": -77.959,
     "text": "Pond Inlet",
     "sub": "1,555 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 71.22142857142858
    },
    {
     "lat": 67.557,
     "lon": -64.031,
     "text": "Qikiqtarjuaq",
     "sub": "593 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.84714285714286
    },
    {
     "lat": 62.809,
     "lon": -92.085,
     "text": "Rankin Inlet",
     "sub": "2,975 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 73.25
    },
    {
     "lat": 74.697,
     "lon": -94.829,
     "text": "Resolute",
     "sub": "183 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.26142857142857
    },
    {
     "lat": 56.542,
     "lon": -79.225,
     "text": "Sanikiluaq",
     "sub": "1,010 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.44285714285715
    },
    {
     "lat": 69.536,
     "lon": -93.532,
     "text": "Taloyoak",
     "sub": "1,029 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 70.47
    },
    {
     "lat": 62.171,
     "lon": -92.58,
     "text": "Whale Cove",
     "sub": "470 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.67142857142858
    },
    {
     "lat": 62.846,
     "lon": -69.868,
     "text": "Kimmirut",
     "sub": "426 people · modelled buildings on piles where permafrost",
     "priority": 62,
     "lift": 69.60857142857142
    }
   ],
   "movers": []
  },
  {
   "id": "nature",
   "color": "#2f7d4f",
   "markers": [
    {
     "lat": 81.5,
     "lon": -72.0,
     "w": 90000,
     "d": 90000,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 72.5,
     "lon": -80.0,
     "w": 90000,
     "d": 90000,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 65.5,
     "lon": -87.0,
     "w": 90000,
     "d": 90000,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 66.8,
     "lon": -65.5,
     "w": 90000,
     "d": 90000,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 76.0,
     "lon": -98.0,
     "w": 82841.78381784476,
     "d": 82841.78381784476,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 63.75,
     "lon": -68.55,
     "w": 960.9127524608776,
     "d": 960.9127524608776,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 63.72,
     "lon": -68.5,
     "w": 749.3321287841638,
     "d": 749.3321287841638,
     "h": 6,
     "lift": 2,
     "color": "#2f7d4f",
     "wrap": "park-canopy"
    },
    {
     "lat": 66.8,
     "lon": -65.5,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#c9d4dc",
     "wrap": "forest-canopy"
    },
    {
     "lat": 63.0,
     "lon": -92.0,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#7d8f52",
     "wrap": "forest-canopy"
    },
    {
     "lat": 60.5,
     "lon": -97.0,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#4a7d4f",
     "wrap": "forest-canopy"
    },
    {
     "lat": 72.0,
     "lon": -85.0,
     "w": 16000,
     "d": 16000,
     "h": 18,
     "color": "#96986e",
     "wrap": "forest-canopy"
    },
    {
     "lat": 63.74958,
     "lon": -68.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.7497,
     "lon": -68.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.74982,
     "lon": -68.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.74994,
     "lon": -68.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.75006,
     "lon": -68.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.75018,
     "lon": -68.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.7503,
     "lon": -68.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.75042,
     "lon": -68.55032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.74958,
     "lon": -68.55015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.7497,
     "lon": -68.55015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.74982,
     "lon": -68.55015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.74994,
     "lon": -68.55015999999999,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.71958,
     "lon": -68.50032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.719699999999996,
     "lon": -68.50032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.71982,
     "lon": -68.50032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.71994,
     "lon": -68.50032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.72006,
     "lon": -68.50032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.72018,
     "lon": -68.50032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.7203,
     "lon": -68.50032,
     "w": 1.8,
     "d": 1.5,
     "h": 0.75,
     "color": "#8a5a33",
     "wrap": "picnic-wood"
    },
    {
     "lat": 63.72042,
     "lon": -68.50032,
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
     "lat": 81.5,
     "lon": -72.0,
     "text": "Quttinirpaaq National Park",
     "sub": "3,777,500 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 72.5,
     "lon": -80.0,
     "text": "Sirmilik National Park",
     "sub": "2,220,000 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 65.5,
     "lon": -87.0,
     "text": "Ukkusiksalik National Park",
     "sub": "2,088,500 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 66.8,
     "lon": -65.5,
     "text": "Auyuittuq National Park",
     "sub": "1,908,900 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 76.0,
     "lon": -98.0,
     "text": "Qausuittuq National Park",
     "sub": "1,100,000 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 63.75,
     "lon": -68.55,
     "text": "Sylvia Grinnell Territorial Park",
     "sub": "148 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 63.72,
     "lon": -68.5,
     "text": "Iqaluit Kuunga Territorial Park",
     "sub": "90 ha · simplified disc, not surveyed boundary",
     "priority": 88,
     "lift": 400
    },
    {
     "lat": 66.8,
     "lon": -65.5,
     "text": "Alpine / Ice Caps",
     "sub": "rock, Penny/Barnes ice caps, glaciers",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 63.0,
     "lon": -92.0,
     "text": "Low Arctic Shrub",
     "sub": "dwarf birch, willow, sedge",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 60.5,
     "lon": -97.0,
     "text": "Treeline Fringe (south Kivalliq)",
     "sub": "sparse spruce near treeline",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 72.0,
     "lon": -85.0,
     "text": "Arctic Tundra / Polar Desert",
     "sub": "treeless tundra to polar desert, permafrost",
     "priority": 72,
     "lift": 250
    },
    {
     "lat": 63.75,
     "lon": -68.55,
     "text": "Sylvia Grinnell Park picnic area",
     "sub": "5–12 picnic tables (labelled estimate)",
     "priority": 64,
     "lift": 30
    },
    {
     "lat": 63.72,
     "lon": -68.5,
     "text": "Iqaluit Kuunga picnic area",
     "sub": "3–8 picnic tables (labelled estimate)",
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
     "lat": 63.756,
     "lon": -68.555,
     "w": 61,
     "d": 2622,
     "h": 1.2,
     "heading": 2.9670597283903604,
     "color": "#3a4048",
     "wrap": "runway"
    },
    {
     "lat": 63.756,
     "lon": -68.555,
     "w": 220,
     "d": 80,
     "h": 22,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 62.811,
     "lon": -92.116,
     "w": 46,
     "d": 1829,
     "h": 1.2,
     "heading": 2.443460952792061,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 62.811,
     "lon": -92.116,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 69.108,
     "lon": -105.138,
     "w": 46,
     "d": 1524,
     "h": 1.2,
     "heading": 2.2689280275926285,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 69.108,
     "lon": -105.138,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 74.717,
     "lon": -94.969,
     "w": 61,
     "d": 1981,
     "h": 1.2,
     "heading": 2.9670597283903604,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 74.717,
     "lon": -94.969,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 64.299,
     "lon": -96.078,
     "w": 46,
     "d": 1524,
     "h": 1.2,
     "heading": 2.6179938779914944,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 64.299,
     "lon": -96.078,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 61.094,
     "lon": -94.071,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.6179938779914944,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 61.094,
     "lon": -94.071,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 69.365,
     "lon": -81.816,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.6179938779914944,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 69.365,
     "lon": -81.816,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 72.687,
     "lon": -77.967,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.9198621771937625,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 72.687,
     "lon": -77.967,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 76.426,
     "lon": -82.909,
     "w": 23,
     "d": 1067,
     "h": 1.2,
     "heading": 1.3962634015954636,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 76.426,
     "lon": -82.909,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 64.193,
     "lon": -83.359,
     "w": 46,
     "d": 1524,
     "h": 1.2,
     "heading": 2.9670597283903604,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 64.193,
     "lon": -83.359,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 68.776,
     "lon": -81.243,
     "w": 46,
     "d": 1676,
     "h": 1.2,
     "heading": 2.9670597283903604,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 68.776,
     "lon": -81.243,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 70.486,
     "lon": -68.517,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.5707963267948966,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 70.486,
     "lon": -68.517,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 66.145,
     "lon": -65.714,
     "w": 30,
     "d": 884,
     "h": 1.2,
     "heading": 1.0471975511965976,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 66.145,
     "lon": -65.714,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 67.545,
     "lon": -64.032,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 0.5235987755982988,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 67.545,
     "lon": -64.032,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 64.23,
     "lon": -76.527,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.2689280275926285,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 64.23,
     "lon": -76.527,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 62.849,
     "lon": -69.864,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.443460952792061,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 62.849,
     "lon": -69.864,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 69.537,
     "lon": -93.577,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 3.141592653589793,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 69.537,
     "lon": -93.577,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 68.636,
     "lon": -95.85,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.443460952792061,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 68.636,
     "lon": -95.85,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 68.534,
     "lon": -89.808,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.5707963267948966,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 68.534,
     "lon": -89.808,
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
     "lat": 66.521,
     "lon": -86.242,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.7453292519943295,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 66.521,
     "lon": -86.242,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 63.347,
     "lon": -90.731,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.0943951023931953,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 63.347,
     "lon": -90.731,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 62.17,
     "lon": -92.598,
     "w": 23,
     "d": 1067,
     "h": 1.2,
     "heading": 2.9670597283903604,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 62.17,
     "lon": -92.598,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 56.537,
     "lon": -79.247,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 1.5707963267948966,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 56.537,
     "lon": -79.247,
     "w": 120,
     "d": 80,
     "h": 12,
     "color": "#d8dee6",
     "wrap": "airport-terminal"
    },
    {
     "lat": 73.006,
     "lon": -85.047,
     "w": 30,
     "d": 1219,
     "h": 1.2,
     "heading": 2.6179938779914944,
     "color": "#3a4048",
     "wrap": "gravel-strip"
    },
    {
     "lat": 73.006,
     "lon": -85.047,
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
       63.767597942545805,
       -68.55962472725106
      ],
      [
       63.744402057454195,
       -68.55037527274895
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       62.817293097765294,
       -92.12755662530483
      ],
      [
       62.804706902234706,
       -92.10444337469517
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       69.1123999654921,
       -105.15270432858195
      ],
      [
       69.1036000345079,
       -105.12329567141806
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       74.72576259503556,
       -94.9748617565145
      ],
      [
       74.70823740496444,
       -94.96313824348549
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       64.30492805747112,
       -96.08589200914528
      ],
      [
       64.2930719425289,
       -96.07010799085472
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       61.09874166801659,
       -94.07666352963012
      ],
      [
       61.089258331983416,
       -94.06533647036987
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       69.36974166801659,
       -81.82376815918916
      ],
      [
       69.3602583319834,
       -81.80823184081085
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       72.68887263095003,
       -77.98428883835896
      ],
      [
       72.68512736904997,
       -77.94971116164103
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       76.42516779282442,
       -82.92910933435365
      ],
      [
       76.42683220717558,
       -82.88889066564636
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       64.19974113823028,
       -83.36173037527531
      ],
      [
       64.18625886176972,
       -83.35626962472467
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       68.78341348272569,
       -81.24661089119397
      ],
      [
       68.7685865172743,
       -81.23938910880602
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       70.486,
       -68.5333910095607
      ],
      [
       70.486,
       -68.50060899043929
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       66.14301473230327,
       -65.72250243691369
      ],
      [
       66.14698526769672,
       -65.70549756308631
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       67.54025833198341,
       -64.03916729443532
      ],
      [
       67.5497416680166,
       -64.02483270556468
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       64.2335193949704,
       -76.53664728846107
      ],
      [
       64.22648060502961,
       -76.51735271153893
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       62.85319425159972,
       -69.87171226974137
      ],
      [
       62.844805748400276,
       -69.85628773025864
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       69.54247520661157,
       -93.577
      ],
      [
       69.53152479338844,
       -93.577
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       68.64019425159972,
       -95.85966092515258
      ],
      [
       68.63180574840027,
       -95.8403390748474
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       68.534,
       -89.82296166403853
      ],
      [
       68.534,
       -89.79303833596148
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
       66.52195075965045,
       -86.25553376264081
      ],
      [
       66.52004924034955,
       -86.2284662373592
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       63.34973760330578,
       -90.74157025387136
      ],
      [
       63.34426239669422,
       -90.72042974612863
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       62.17471968142501,
       -92.59978260176858
      ],
      [
       62.16528031857499,
       -92.59621739823142
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       56.537,
       -79.25692967499818
      ],
      [
       56.537,
       -79.23707032500182
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       73.01074166801659,
       -85.05636664283732
      ],
      [
       73.00125833198341,
       -85.03763335716268
      ]
     ],
     "color": "#eaf6ff",
     "lift": 3,
     "wrap": "runway-centreline"
    },
    {
     "points": [
      [
       63.756,
       -68.555
      ],
      [
       54.539,
       -72.112
      ],
      [
       45.322,
       -75.669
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
       62.811,
       -92.116
      ],
      [
       56.3605,
       -94.67750000000001
      ],
      [
       49.91,
       -97.239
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
       69.108,
       -105.138
      ],
      [
       65.7855,
       -109.789
      ],
      [
       62.463,
       -114.44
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
       63.756,
       -68.555
      ],
      [
       63.283500000000004,
       -80.3355
      ],
      [
       62.811,
       -92.116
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
       62.811,
       -92.116
      ],
      [
       63.55500000000001,
       -94.09700000000001
      ],
      [
       64.299,
       -96.078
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
       62.811,
       -92.116
      ],
      [
       61.9525,
       -93.0935
      ],
      [
       61.094,
       -94.071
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
       63.756,
       -68.555
      ],
      [
       64.9505,
       -67.1345
      ],
      [
       66.145,
       -65.714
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
       63.756,
       -68.555
      ],
      [
       63.993,
       -72.541
      ],
      [
       64.23,
       -76.527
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
       63.756,
       -68.555
      ],
      [
       63.302499999999995,
       -69.2095
      ],
      [
       62.849,
       -69.864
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
       63.756,
       -68.555
      ],
      [
       66.56049999999999,
       -75.1855
      ],
      [
       69.365,
       -81.816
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
       69.365,
       -81.816
      ],
      [
       71.026,
       -79.89150000000001
      ],
      [
       72.687,
       -77.967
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
       72.687,
       -77.967
      ],
      [
       72.84649999999999,
       -81.507
      ],
      [
       73.006,
       -85.047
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
       74.717,
       -94.969
      ],
      [
       75.5715,
       -88.939
      ],
      [
       76.426,
       -82.909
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
       69.108,
       -105.138
      ],
      [
       68.872,
       -100.494
      ],
      [
       68.636,
       -95.85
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
       68.636,
       -95.85
      ],
      [
       69.0865,
       -94.7135
      ],
      [
       69.537,
       -93.577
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
       67.817,
       -115.144
      ],
      [
       68.4625,
       -110.141
      ],
      [
       69.108,
       -105.138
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
       64.193,
       -83.359
      ],
      [
       63.501999999999995,
       -87.7375
      ],
      [
       62.811,
       -92.116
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
       56.537,
       -79.247
      ],
      [
       60.1465,
       -73.90100000000001
      ],
      [
       63.756,
       -68.555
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
     "lat": 63.756,
     "lon": -68.555,
     "text": "YFB · Iqaluit Intl",
     "sub": "runway 2,622 m",
     "priority": 94,
     "lift": 140
    },
    {
     "lat": 62.811,
     "lon": -92.116,
     "text": "YRT · Rankin Inlet",
     "sub": "runway 1,829 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 69.108,
     "lon": -105.138,
     "text": "YCB · Cambridge Bay",
     "sub": "runway 1,524 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 74.717,
     "lon": -94.969,
     "text": "YRB · Resolute Bay",
     "sub": "runway 1,981 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 64.299,
     "lon": -96.078,
     "text": "YBK · Baker Lake",
     "sub": "runway 1,524 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 61.094,
     "lon": -94.071,
     "text": "YEK · Arviat",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 69.365,
     "lon": -81.816,
     "text": "YGT · Igloolik",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 72.687,
     "lon": -77.967,
     "text": "YIO · Pond Inlet",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 76.426,
     "lon": -82.909,
     "text": "YGZ · Grise Fiord",
     "sub": "runway 1,067 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 64.193,
     "lon": -83.359,
     "text": "YZS · Coral Harbour",
     "sub": "runway 1,524 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 68.776,
     "lon": -81.243,
     "text": "YUX · Hall Beach / Sanirajak",
     "sub": "runway 1,676 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 70.486,
     "lon": -68.517,
     "text": "YCY · Clyde River",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 66.145,
     "lon": -65.714,
     "text": "YXP · Pangnirtung",
     "sub": "runway 884 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 67.545,
     "lon": -64.032,
     "text": "YVM · Qikiqtarjuaq",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 64.23,
     "lon": -76.527,
     "text": "YTE · Kinngait",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 62.849,
     "lon": -69.864,
     "text": "YLC · Kimmirut",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 69.537,
     "lon": -93.577,
     "text": "YYH · Taloyoak",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 68.636,
     "lon": -95.85,
     "text": "YGJ · Gjoa Haven",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 68.534,
     "lon": -89.808,
     "text": "YBB · Kugaaruk",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 67.817,
     "lon": -115.144,
     "text": "YCO · Kugluktuk",
     "sub": "runway 1,676 m",
     "priority": 82,
     "lift": 140
    },
    {
     "lat": 66.521,
     "lon": -86.242,
     "text": "YUT · Naujaat",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 63.347,
     "lon": -90.731,
     "text": "YCS · Chesterfield Inlet",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 62.17,
     "lon": -92.598,
     "text": "YHK · Gjoa Haven alt / Whale Cove",
     "sub": "runway 1,067 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 56.537,
     "lon": -79.247,
     "text": "YSK · Sanikiluaq",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    },
    {
     "lat": 73.006,
     "lon": -85.047,
     "text": "YAB · Arctic Bay",
     "sub": "runway 1,219 m",
     "priority": 70,
     "lift": 140
    }
   ],
   "movers": [
    {
     "points": [
      [
       63.756,
       -68.555
      ],
      [
       54.539,
       -72.112
      ],
      [
       45.322,
       -75.669
      ]
     ],
     "speedKmh": 780,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 10600,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YFB → YOW · 737-400",
     "sub": "780 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.811,
       -92.116
      ],
      [
       56.3605,
       -94.67750000000001
      ],
      [
       49.91,
       -97.239
      ]
     ],
     "speedKmh": 780,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 10600,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YRT → YWG · 737-400",
     "sub": "780 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       69.108,
       -105.138
      ],
      [
       65.7855,
       -109.789
      ],
      [
       62.463,
       -114.44
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YCB → YZF · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       63.756,
       -68.555
      ],
      [
       63.283500000000004,
       -80.3355
      ],
      [
       62.811,
       -92.116
      ]
     ],
     "speedKmh": 780,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 10600,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YFB → YRT · 737-400",
     "sub": "780 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.811,
       -92.116
      ],
      [
       63.55500000000001,
       -94.09700000000001
      ],
      [
       64.299,
       -96.078
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YRT → YBK · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       62.811,
       -92.116
      ],
      [
       61.9525,
       -93.0935
      ],
      [
       61.094,
       -94.071
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YRT → YEK · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       63.756,
       -68.555
      ],
      [
       64.9505,
       -67.1345
      ],
      [
       66.145,
       -65.714
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YFB → YXP · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       63.756,
       -68.555
      ],
      [
       63.993,
       -72.541
      ],
      [
       64.23,
       -76.527
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YFB → YTE · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       63.756,
       -68.555
      ],
      [
       63.302499999999995,
       -69.2095
      ],
      [
       62.849,
       -69.864
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YFB → YLC · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       63.756,
       -68.555
      ],
      [
       66.56049999999999,
       -75.1855
      ],
      [
       69.365,
       -81.816
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YFB → YGT · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       69.365,
       -81.816
      ],
      [
       71.026,
       -79.89150000000001
      ],
      [
       72.687,
       -77.967
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YGT → YIO · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       72.687,
       -77.967
      ],
      [
       72.84649999999999,
       -81.507
      ],
      [
       73.006,
       -85.047
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YIO → YAB · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       74.717,
       -94.969
      ],
      [
       75.5715,
       -88.939
      ],
      [
       76.426,
       -82.909
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YRB → YGZ · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       69.108,
       -105.138
      ],
      [
       68.872,
       -100.494
      ],
      [
       68.636,
       -95.85
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YCB → YGJ · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       68.636,
       -95.85
      ],
      [
       69.0865,
       -94.7135
      ],
      [
       69.537,
       -93.577
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YGJ → YYH · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       67.817,
       -115.144
      ],
      [
       68.4625,
       -110.141
      ],
      [
       69.108,
       -105.138
      ]
     ],
     "speedKmh": 480,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 6100,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YCO → YCB · ATR 42",
     "sub": "480 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       64.193,
       -83.359
      ],
      [
       63.501999999999995,
       -87.7375
      ],
      [
       62.811,
       -92.116
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YZS → YRT · Twin Otter",
     "sub": "300 km/h cruise · modelled, not live",
     "maxAlt": 3800000
    },
    {
     "points": [
      [
       56.537,
       -79.247
      ],
      [
       60.1465,
       -73.90100000000001
      ],
      [
       63.756,
       -68.555
      ]
     ],
     "speedKmh": 300,
     "w": 30,
     "d": 36,
     "h": 6,
     "lift": 3000,
     "color": "#ffffff",
     "wrap": "aircraft",
     "label": "YSK → YFB · Twin Otter",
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
     "lat": 63.749,
     "lon": -68.52,
     "w": 220,
     "d": 220,
     "h": 24,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 73.036,
     "lon": -85.153,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 61.108,
     "lon": -94.057,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 64.319,
     "lon": -96.018,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 69.117,
     "lon": -105.053,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 64.231,
     "lon": -76.538,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 63.341,
     "lon": -90.704,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 70.467,
     "lon": -68.583,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 64.137,
     "lon": -83.164,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 68.635,
     "lon": -95.849,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 76.42,
     "lon": -82.895,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 68.776,
     "lon": -81.243,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 69.376,
     "lon": -81.799,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 68.534,
     "lon": -89.825,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 67.825,
     "lon": -115.095,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 66.521,
     "lon": -86.242,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 66.147,
     "lon": -65.713,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 72.7,
     "lon": -77.959,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 67.557,
     "lon": -64.031,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.809,
     "lon": -92.085,
     "w": 180,
     "d": 180,
     "h": 20,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 74.697,
     "lon": -94.829,
     "w": 100,
     "d": 100,
     "h": 12,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 56.542,
     "lon": -79.225,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 69.536,
     "lon": -93.532,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.171,
     "lon": -92.58,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 62.846,
     "lon": -69.868,
     "w": 140,
     "d": 140,
     "h": 16,
     "color": "#e8b88a",
     "wrap": "people-cloth"
    },
    {
     "lat": 66.5,
     "lon": -85.0,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 72.7,
     "lon": -77.96,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 66.5,
     "lon": -86.24,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 64.32,
     "lon": -96.02,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 69.12,
     "lon": -105.05,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 68.78,
     "lon": -81.24,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 63.75,
     "lon": -68.52,
     "w": 26,
     "d": 12,
     "h": 7,
     "color": "#6b8e5a",
     "wrap": "animal-fur"
    },
    {
     "lat": 63.75,
     "lon": -68.52,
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
     "lat": 66.5,
     "lon": -85.0,
     "text": "Polar bear (nanuq)",
     "sub": "sea ice, Hudson/Foxe · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 72.7,
     "lon": -77.96,
     "text": "Narwhal",
     "sub": "Pond Inlet / Eclipse Sound · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 66.5,
     "lon": -86.24,
     "text": "Beluga whale",
     "sub": "Repulse Bay / Naujaat · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 64.32,
     "lon": -96.02,
     "text": "Barren-ground caribou (tuktu)",
     "sub": "Beverly/Qamanirjuaq herds · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 69.12,
     "lon": -105.05,
     "text": "Musk ox (umingmak)",
     "sub": "Victoria Island · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 68.78,
     "lon": -81.24,
     "text": "Walrus",
     "sub": "Foxe Basin · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 63.75,
     "lon": -68.52,
     "text": "Rock ptarmigan (territorial bird)",
     "sub": "tundra · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 63.75,
     "lon": -68.52,
     "text": "Canadian Inuit Dog",
     "sub": "community dog teams · habitat pattern, not tracked",
     "priority": 68,
     "lift": 60
    },
    {
     "lat": 63.75,
     "lon": -68.52,
     "text": "Iqaluit",
     "sub": "Jan -26.9°C · Jul 8.0°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    },
    {
     "lat": 62.81,
     "lon": -92.09,
     "text": "Rankin Inlet",
     "sub": "Jan -30.0°C · Jul 10.5°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    },
    {
     "lat": 69.12,
     "lon": -105.05,
     "text": "Cambridge Bay",
     "sub": "Jan -32.0°C · Jul 9.5°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    },
    {
     "lat": 76.42,
     "lon": -82.9,
     "text": "Grise Fiord",
     "sub": "Jan -31.5°C · Jul 5.5°C · normals, not live weather",
     "priority": 62,
     "lift": 180
    }
   ],
   "movers": [
    {
     "points": [
      [
       60.0,
       -86.0
      ],
      [
       62.81,
       -92.09
      ]
     ],
     "speedKmh": 22,
     "w": 28,
     "d": 130,
     "h": 18,
     "lift": 10,
     "color": "#ffffff",
     "wrap": "vessel-hull",
     "label": "Sealift ship (modelled, summer window)",
     "sub": "12 kn · modelled, not live",
     "maxAlt": 1200000
    },
    {
     "points": [
      [
       60.0,
       -64.0
      ],
      [
       63.72,
       -68.55
      ]
     ],
     "speedKmh": 22,
     "w": 28,
     "d": 130,
     "h": 18,
     "lift": 10,
     "color": "#ffffff",
     "wrap": "vessel-hull",
     "label": "Sealift ship Baffin (modelled)",
     "sub": "12 kn · modelled, not live",
     "maxAlt": 1200000
    },
    {
     "points": [
      [
       63.745,
       -68.53
      ],
      [
       63.755,
       -68.51
      ]
     ],
     "speedKmh": 40,
     "w": 2,
     "d": 5,
     "h": 1.8,
     "lift": 2,
     "color": "#f5c542",
     "wrap": "people-cloth",
     "label": "Iqaluit local traffic (modelled 40 km/h, no road out)",
     "sub": "modelled traffic, not live",
     "maxAlt": 400000
    },
    {
     "points": [
      [
       73.036,
       -85.153
      ],
      [
       73.06,
       -84.55
      ]
     ],
     "speedKmh": 60,
     "w": 2,
     "d": 5,
     "h": 1.8,
     "lift": 2,
     "color": "#f5c542",
     "wrap": "people-cloth",
     "label": "Arctic Bay–Nanisivik road traffic (modelled 60 km/h)",
     "sub": "modelled traffic, not live",
     "maxAlt": 400000
    }
   ]
  }
 ]
}));
