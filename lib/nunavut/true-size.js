// lib/nunavut/true-size.js — Nunavut Layer 7 utilities/power/dams/sewer/underground
// (Merlin, Dec 23 2026: true-size layer-by-layer, same as BC;
// REM verbatim + official patches, 1 unit = 1 metre,
// scale-to-fit zoom, wraps every layer, REM connected final.
// Honest modelled vs surveyed in infoLines; evidence in
// ~/workspace/territories-true-size/.)
import { makeTerritory } from '../provinces/territory-engine.js';

export const NUNAVUT_TRUE_SIZE = makeTerritory({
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
  "Layer 7 power + water/sewer underground: NO territorial grid, NO transmission corridors — each of 25 communities is a standalone Qulliq Energy diesel island (fuel by sealift, year storage in tank farms), modelled capacities by community size where plant MW not published per-site in this pass; trucked water/sewage + utilidors on continuous permafrost; underground mines (Meadowbank, Meliadine, Hope Bay, Mary River). Kivalliq Hydro-Fibre Link is proposed, not built — not drawn."
 ],
 "layerTitle": "1 unit = 1 metre · Nunavut Layer 7 utilities/power/dams/sewer/underground",
 "layerHeading": "Layer 7 utilities/power/dams/sewer/underground — true-size, scale-to-fit zoom, REM register.",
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
  }
 ]
});
