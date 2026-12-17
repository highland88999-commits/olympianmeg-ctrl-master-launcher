// lib/dream-engine/lexicon/materials.js
// Compiled local database: colours, materials/textures, sounds (synth
// parameters), geometry specs and size words. No web lookup at runtime —
// everything the Dream Engine knows about how a word looks, feels and
// sounds lives here and in objects.js. Expand by adding rows.

// word -> hex colour
export const COLORS = {
  red:'#c0392b', crimson:'#dc143c', scarlet:'#ff2400', ruby:'#9b111e', rose:'#e8a0b4',
  pink:'#f2a7c3', magenta:'#d6336c', orange:'#e67e22', amber:'#e8a317', peach:'#ffdab9',
  coral:'#ff7f50', yellow:'#f1c40f', gold:'#c9a227', golden:'#d4af37', lemon:'#f5e663',
  cream:'#f5e6c8', ivory:'#fffff0', white:'#f4f6f8', silver:'#c0c6ce', grey:'#8a8f98',
  gray:'#8a8f98', charcoal:'#36454f', black:'#14141c', obsidian:'#0d0d14', brown:'#7b4a2b',
  tan:'#d2b48c', beige:'#e3d5b8', green:'#2e8b57', emerald:'#0f9d6c', teal:'#159a9c',
  mint:'#98e8c1', lime:'#a4c639', olive:'#808000', jade:'#00a86b', forest:'#1e5631',
  blue:'#2e5fa3', azure:'#2f7fd0', sky:'#87ceeb', navy:'#1b2a4a', indigo:'#3f51b5',
  violet:'#7c4dff', purple:'#6a3fa0', lavender:'#b8a9e8', lilac:'#c8a2c8', plum:'#8e4585',
  turquoise:'#40c4c4', cyan:'#35c4d8', aqua:'#4fd8c8', bronze:'#a97142', copper:'#b87333',
  brass:'#b5a642', pearl:'#eae6da', crystal:'#bfe9ff', transparent:'#cfe8ff',
};

// material word -> surface spec (texture name is procedural in the renderer:
// roughness/metalness/emissive carry the look; pattern names the finish)
export const MATERIALS = {
  stone:{color:'#8a8f98',roughness:0.95,metalness:0,pattern:'rough-hewn'},
  granite:{color:'#6e7278',roughness:0.8,metalness:0.05,pattern:'speckled'},
  marble:{color:'#ece8e0',roughness:0.25,metalness:0.05,pattern:'veined'},
  sandstone:{color:'#d8b98a',roughness:0.9,metalness:0,pattern:'layered'},
  brick:{color:'#a0522d',roughness:0.9,metalness:0,pattern:'coursed'},
  rock:{color:'#5d6066',roughness:1,metalness:0,pattern:'craggy'},
  obsidian:{color:'#14141e',roughness:0.2,metalness:0.3,pattern:'glassy'},
  wood:{color:'#8a5a33',roughness:0.8,metalness:0,pattern:'grain'},
  ebony:{color:'#241a12',roughness:0.4,metalness:0.1,pattern:'polished-grain'},
  paper:{color:'#f2e8d0',roughness:0.9,metalness:0,pattern:'fibrous'},
  cloth:{color:'#7a6aa8',roughness:1,metalness:0,pattern:'woven'},
  leaf:{color:'#2e7d4f',roughness:0.9,metalness:0,pattern:'leafy'},
  petal:{color:'#e8a0b4',roughness:0.7,metalness:0,pattern:'velvet'},
  fungus:{color:'#c94f6d',roughness:0.6,metalness:0,pattern:'spotted'},
  fur:{color:'#9a7b5a',roughness:1,metalness:0,pattern:'furry'},
  shell:{color:'#f0e6d2',roughness:0.35,metalness:0.05,pattern:'smooth'},
  wax:{color:'#f5e6c8',roughness:0.45,metalness:0,pattern:'translucent'},
  bread:{color:'#d8a860',roughness:0.9,metalness:0,pattern:'crusty'},
  plastic:{color:'#4a90d9',roughness:0.4,metalness:0,pattern:'smooth'},
  glass:{color:'#bfe3f2',roughness:0.08,metalness:0.2,pattern:'clear'},
  mirror:{color:'#dfe8ff',roughness:0.03,metalness:1,pattern:'reflective'},
  crystal:{color:'#9fdcff',roughness:0.1,metalness:0.1,pattern:'faceted',emissive:'#2b7fff',emissiveIntensity:0.55},
  ruby:{color:'#9b111e',roughness:0.15,metalness:0.1,pattern:'faceted',emissive:'#7a0a18',emissiveIntensity:0.5},
  gold:{color:'#d4af37',roughness:0.25,metalness:1,pattern:'polished'},
  silver:{color:'#c9ced6',roughness:0.2,metalness:1,pattern:'polished'},
  copper:{color:'#b87333',roughness:0.35,metalness:1,pattern:'patina'},
  brass:{color:'#b5a642',roughness:0.3,metalness:1,pattern:'polished'},
  bronze:{color:'#a97142',roughness:0.4,metalness:1,pattern:'aged'},
  iron:{color:'#3c3f45',roughness:0.55,metalness:0.9,pattern:'forged'},
  steel:{color:'#9aa3ad',roughness:0.3,metalness:1,pattern:'brushed'},
  chrome:{color:'#e8ecf2',roughness:0.05,metalness:1,pattern:'mirror-polish'},
  water:{color:'#2e7fc2',roughness:0.1,metalness:0.35,pattern:'rippling'},
  ice:{color:'#cfeef8',roughness:0.15,metalness:0.1,pattern:'frozen'},
  snow:{color:'#f4f8fc',roughness:0.85,metalness:0,pattern:'powder'},
  cloud:{color:'#e8e4f4',roughness:1,metalness:0,pattern:'billowing'},
  fire:{color:'#ff8c3a',roughness:0.4,metalness:0,pattern:'flame',emissive:'#ff6a00',emissiveIntensity:1.6},
  starlight:{color:'#ffe9a8',roughness:0.3,metalness:0,pattern:'glowing',emissive:'#ffd98a',emissiveIntensity:1.4},
  moonrock:{color:'#cfd2d8',roughness:0.9,metalness:0,pattern:'cratered',emissive:'#8a94b8',emissiveIntensity:0.35},
  rainbow:{color:'#b48ce8',roughness:0.4,metalness:0,pattern:'spectrum',emissive:'#7c4dff',emissiveIntensity:0.7},
};

// sound word -> WebAudio synth recipe (no audio files, no web)
export const SOUNDS = {
  bell:{kind:'tone',wave:'sine',freq:523,decay:2.4,partials:[1,2.76,5.4]},
  chime:{kind:'tone',wave:'sine',freq:1318,decay:1.6,partials:[1,3.9]},
  hum:{kind:'tone',wave:'triangle',freq:110,decay:3,partials:[1,2]},
  tick:{kind:'click',freq:2000,decay:0.06},
  clang:{kind:'tone',wave:'square',freq:740,decay:0.7,partials:[1,1.51,2.09]},
  thud:{kind:'tone',wave:'sine',freq:72,decay:0.5,partials:[1]},
  pop:{kind:'tone',wave:'sine',freq:420,decay:0.18,glide:0.4},
  creak:{kind:'tone',wave:'sawtooth',freq:140,decay:0.8,glide:1.6},
  step:{kind:'noise',filter:400,decay:0.12},
  rustle:{kind:'noise',filter:2400,decay:0.7},
  wind:{kind:'noise',filter:600,decay:2.6,swell:true},
  waves:{kind:'noise',filter:500,decay:3,swell:true},
  waterfall:{kind:'noise',filter:1400,decay:2.6},
  flicker:{kind:'noise',filter:3000,decay:0.4},
  horn:{kind:'tone',wave:'sawtooth',freq:98,decay:1.8,partials:[1,2,3]},
  engine:{kind:'tone',wave:'sawtooth',freq:64,decay:1.6,partials:[1,2.02]},
  call:{kind:'tone',wave:'triangle',freq:660,decay:0.7,glide:1.35},
  heartbeat:{kind:'tone',wave:'sine',freq:55,decay:0.9,double:true},
  strum:{kind:'tone',wave:'triangle',freq:196,decay:1.4,partials:[1,2,3,4]},
  piano:{kind:'tone',wave:'triangle',freq:261,decay:1.8,partials:[1,2,3]},
};

// geometry spec per archetype: primitives the renderer composes + math
export const GEOMETRY = {
  tower:{parts:['cylinder','cone','sphere'],formula:'V=πr²h'}, castle:{parts:['box','cylinder×4','cone×4'],formula:'V=lwh'},
  house:{parts:['box','prism-roof','box-door'],formula:'V=lwh'}, lighthouse:{parts:['cylinder','cylinder-lamp','cone'],formula:'V=πr²h'},
  windmill:{parts:['cylinder','box×4 blades'],formula:'A=πr²'}, tent:{parts:['prism','cylinder-pole'],formula:'V=½lwh'},
  arch:{parts:['box×2','half-torus'],formula:'C=πr'}, door:{parts:['box×3','box-panel'],formula:'A=wh'},
  gate:{parts:['cylinder×2','box','plane-glow'],formula:'A=wh'}, wall:{parts:['box','box×4 merlons'],formula:'V=lwh'},
  bridge:{parts:['box-deck','half-torus','box×5 posts'],formula:'span=l'}, staircase:{parts:['box×8 steps'],formula:'rise/run'},
  pillar:{parts:['box','cylinder','box'],formula:'V=πr²h'}, obelisk:{parts:['tapered-box','pyramidion'],formula:'V=⅓Bh'},
  monolith:{parts:['box'],formula:'V=lwh'}, dome:{parts:['cylinder','hemisphere'],formula:'V=⅔πr³'},
  pyramid:{parts:['cone-4'],formula:'V=⅓Bh'}, mountain:{parts:['cone-7','cone-snow'],formula:'V=⅓πr²h'},
  island:{parts:['inverted-cone','cylinder'],formula:'V=⅓πr²h'}, 'water-plane':{parts:['circle'],formula:'A=πr²'},
  waterfall:{parts:['plane','circle-pool'],formula:'Q=Av'}, tree:{parts:['cylinder-trunk','sphere×3 canopy'],formula:'V=4⁄3πr³'},
  flower:{parts:['cylinder-stem','sphere×6 petals'],formula:'A=πr²'}, mushroom:{parts:['cylinder','hemisphere-cap'],formula:'V=⅔πr³'},
  crystal:{parts:['octahedron','cylinder-base'],formula:'V=√2⁄3a³'}, 'floating-rock':{parts:['dodecahedron'],formula:'V≈7.66a³'},
  sphere:{parts:['sphere'],formula:'V=4⁄3πr³'}, egg:{parts:['scaled-sphere'],formula:'V=4⁄3πab²'},
  ring:{parts:['torus'],formula:'V=2π²Rr²'}, moon:{parts:['sphere','sphere-shadow'],formula:'V=4⁄3πr³'},
  sun:{parts:['sphere','cone×8 rays'],formula:'V=4⁄3πr³'}, star:{parts:['octahedron×2'],formula:'V=√2⁄3a³'},
  cloud:{parts:['sphere×5'],formula:'V=Σ4⁄3πr³'}, rainbow:{parts:['half-torus×3 bands'],formula:'C=πr'},
  candle:{parts:['cylinder','sphere-flame'],formula:'V=πr²h'}, lamp:{parts:['cylinder','sphere-globe'],formula:'V=4⁄3πr³'},
  mirror:{parts:['torus','circle'],formula:'A=πr²'}, clock:{parts:['cylinder-face','box×2 hands'],formula:'θ=2πt⁄12'},
  book:{parts:['box','box-pages'],formula:'V=lwh'}, key:{parts:['torus-bow','cylinder-shaft','box-bit'],formula:'—'},
  sword:{parts:['box-blade','box-guard','cylinder-grip'],formula:'—'}, crown:{parts:['cylinder-band','cone×6 points'],formula:'C=2πr'},
  chair:{parts:['box-seat','box-back','cylinder×4 legs'],formula:'—'}, table:{parts:['box-top','cylinder×4 legs'],formula:'A=lw'},
  boat:{parts:['box-hull','cylinder-mast','plane-sail'],formula:'displacement=ρV'},
  vehicle:{parts:['box-body','box-cabin','cylinder×4 wheels'],formula:'v=d⁄t'},
  creature:{parts:['sphere-body','sphere-head','cone×2 ears','cylinder-tail'],formula:'—'},
  figure:{parts:['cylinder-body','sphere-head','cylinder×4 limbs'],formula:'—'},
  eye:{parts:['sphere','circle-iris','circle-pupil'],formula:'A=πr²'}, heart:{parts:['sphere×2','cone'],formula:'—'},
  guitar:{parts:['sphere×2 body','box-neck'],formula:'f=v⁄2L'}, piano:{parts:['box','box-keys','cylinder×3 legs'],formula:'f=440·2ⁿ⁄¹²'},
};

// size / quantity / position words
export const SIZE_WORDS = {
  tiny:0.25, miniature:0.3, small:0.55, little:0.6, short:0.7, narrow:0.7, thin:0.6,
  big:1.8, large:1.9, huge:2.8, enormous:3.6, giant:3.4, gigantic:4, massive:3.2,
  colossal:4.5, tall:1.7, long:1.8, wide:1.7, fat:1.5, endless:3, infinite:3.5,
};
export const NUMBER_WORDS = {
  a:1, an:1, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8,
  nine:9, ten:10, eleven:11, twelve:12, dozen:12, many:8, several:5, few:3,
  pair:2, flock:9, forest:10, field:9, row:6, circle:8, ring:8, army:10,
};
