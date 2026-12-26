// Hybrid Tower Phase 2 hall law (pure, headless-testable).
// Themed lazy shells: ONE hall loaded at a time, portal-out to
// existing routes, never embed worlds. God floors 20-43 wear
// their god-planet catalog wraps (sky/ground/centrepiece);
// major worlds 44-65 wear world catalog wraps; suites 1-19
// themed accents. Domain doors are ADDITIONAL doors (proposed
// curation, Merlin can reassign) — directory always works.
import { floorName, floorGroup, roomsOnFloor, isUnderConstruction } from './tower-directory.js';
import { isRealmFloor, sectionLayout, REALM_FLOORS, godSection } from './realm-floors.js';
import { realmGraphics, sunForGodSection } from './realm-floor-graphics.js';

const GODS=['annwn','aphrodite','apollo','ares','artemis','athena','dionysus','diyu','duat','hades','helheim','hell','hephaestus','hermes','hestia','kur','mictlan','naraka','nav','orun','plutus','utilities','xibalba','yomi'];
const GOD_ACCENT={annwn:'#7ee0a3',aphrodite:'#ff7eb6',apollo:'#ffd700',ares:'#ff4444',artemis:'#c0e8ff',athena:'#d8c690',dionysus:'#b26bff',diyu:'#8a7dff',duat:'#ffb347',hades:'#9a6bff',helheim:'#9fd8e8',hell:'#ff5a2a',hephaestus:'#ff8c3a',hermes:'#3ae0c8',hestia:'#ffb27e',kur:'#a8b8c8',mictlan:'#ff9ecb',naraka:'#ff6b4a',nav:'#8fd0ff',orun:'#ffe27e',plutus:'#ffd700',utilities:'#7ee0ff',xibalba:'#c86bff',yomi:'#b8c8ff'};
// Proposed domain doors (additional, never only door).
const DOMAIN={
 ares:[['Sports Complex','/sports-complex'],['Kombat','/kombat'],['Colosseum','/colosseum'],['Training Ground','/training-ground']],
 hephaestus:[['Forge','/forge'],['Saber Forge','/saber-forge'],['Starforge','/starforge'],['Creator','/profile#creator']],
 hermes:[['Store','/store'],['Omega Postal','/omega-postal'],['Agora','/agora'],['Phone Home','/phone-home']],
 aphrodite:[['Agora','/agora'],['Music','/music'],['Persymphony','/persymphony']],
 apollo:[['Music','/music'],['Alexandria','/alexandria'],['Education','/education']],
 athena:[['Education','/education'],['Oracle','/oracle'],['Alexandria','/alexandria'],['Chess','/chess']],
 artemis:[['Earth 2','/earth-2'],['Sanctuary','/sanctuary'],['Tree','/tree']],
 dionysus:[['Music','/music'],['Persymphony','/persymphony'],['Christmas Market','/christmas-market']],
 hestia:[['Housing','/housing'],['Home & Account','/profile'],['Journal','/journal']],
 plutus:[['Wallet','/wallet'],['Auction House','/auction-house'],['Store','/store']],
 utilities:[['Tools','/tools'],['Terminal','/terminal'],['Weather','/weather'],['Compass','/compass']],
 hades:[['Land of the Dead','/land-of-the-dead'],['Underworld','/underworld'],['Cerberus','/cerberus']],
 hell:[['Land of the Dead','/land-of-the-dead'],['Ghost Rider','/ghost-rider']],
 duat:[['Babel','/babel'],['Land of the Dead','/land-of-the-dead']],
};
const WORLD_WRAP={
 44:'/textures/ar/earth2-backdrop.jpg',45:'/textures/mars2/menu/mars2-menu-callout.jpg',
 46:'/textures/ar/blade-backdrop.jpg',47:'/textures/worlds-solar-planets/middle-earth-letter.jpg',
 48:'/textures/worlds-cities-places/hamunaptra-letter.jpg',49:'/textures/excalibur/banner-camelot.jpg',
 50:'/textures/nyc/nyc-artdeco-lobby.jpg',51:'/textures/paris/arc-triomphe.jpg',
 52:'/textures/god-planets/liberty-harbour-sky.jpg',53:'/textures/worlds-cities-places/truman-hero.jpg',
 54:'/textures/worlds-cities-places/babel-district-hero.jpg',55:'/textures/worlds-cities-places/babel-letter.jpg',
 56:'/textures/alien-predator/ap-r2-portal-glow-hive.jpg',57:'/textures/alien-predator/ap-r2-portal-glow-hunter.jpg',
 58:'/textures/alien-predator/ap-r2-portal-glow-pyramid.jpg',59:'/textures/jupiter1/crewdeck/jupiter1-crewdeck-ring.jpg',
 60:'/textures/worlds-cities-places/atlantis-hero.jpg',61:'/textures/worlds-afterlife-myth/land-of-the-dead-hero.jpg',
 62:'/textures/worlds-afterlife-myth/heaven-panel.jpg',63:'/textures/hub-olympus-omega/olympus-eclipse-background.jpg',
 64:'/textures/aethelgard/jaguar-coat-rosette.jpg',65:'/textures/calendar/calendar-bg-storm-coast.jpg',
};
const SUITE_WRAP={1:'/textures/tools-people-life/agora-letter.jpg',2:'/textures/agora/awning-bread.jpg',3:'/textures/tools-money-market/affiliates-letter.jpg',4:'/textures/tools-creator-media/creator-letter.jpg',5:'/textures/music-arena/arena-storm-engine.jpg',6:'/textures/tools-engines-account/admin-bug-reports-hero.jpg',7:'/textures/games-sports/air-hockey-background.jpg',8:'/textures/coney-island/slide-olympus-env.jpg',9:'/textures/worlds-cities-places/babel-district-panel.jpg',10:'/textures/ar/earth2-ground.webp',11:'/textures/worlds-solar-planets/earth-2-letter.jpg',12:'/textures/worlds-afterlife-myth/heaven-orbs.jpg',13:'/textures/worlds-creatures-dark/alien-letter.jpg',14:'/textures/worlds-water-nature/abyssal-voyage-background.jpg',15:'/textures/dream-engine/dream-backdrop.jpg',16:'/textures/worlds-seasonal-play/achievements-background.jpg',17:'/textures/god-planets/hephaestus-sky.jpg',18:'/textures/hub-olympus-omega/olympus-eclipse-background.jpg',19:'/textures/god-planets/apollo-sky.jpg'};
// Growth-floor wraps where a floor has its own world art.
// Floor 70 Monsterverse = the Hollow Earth (Olympian
// Monsterverse); centre portal route /hollow-earth.
const GROWTH_WRAP={70:{sky:'/textures/ar/monster-backdrop.jpg',ground:'/textures/ar/monster-ground.webp',centre:'/textures/ar/monster-backdrop.jpg',border:'/textures/ar/monster-header.jpg'}};
const GUIDES=['Mara','Jun','Vesk','Ora'];
export function hallTheme(floor){
  // Realm floor (288, one per /x realm): wears its god
  // section's wraps and accent.
  if(isRealmFloor(floor)){const r=REALM_FLOORS.find((x)=>x.floor===floor);const god=r.god.toLowerCase();
    // Realm graphics are the floor's main look; the god
    // section's sun type is accent light only (Merlin Dec 23).
    const gfx=realmGraphics(r.slug);const sun=sunForGodSection(r.god);
    return{floor,name:r.name,group:`${r.god} section`,kind:'realm',god,slug:r.slug,
    accent:godSection(r.god).accent,graphics:gfx,sun,
    sky:gfx.sky,ground:gfx.ground,centre:gfx.centre,border:gfx.border,
    guide:GUIDES[floor%4],
    guideLine:`${r.name} realm floor, ${r.god} section, lit by its ${sun.title} sun. Its programs stand in god-section wedges; centre portal enters ${r.route}.`,
    domainDoors:[]};}
  const name=floorName(floor), group=floorGroup(floor);
  if(floor>=20&&floor<=43){const god=GODS[floor-20];return{floor,name,group,kind:'god',god,
    accent:GOD_ACCENT[god]||'#ffd700',
    sky:`/textures/god-planets/${god}-sky.jpg`,ground:`/textures/god-planets/${god}-ground.jpg`,
    centre:`/textures/god-planets/${god}-centrepiece.jpg`,border:`/textures/god-planets/${god}-border.jpg`,
    guide:GUIDES[floor%4],guideLine:`${name}. The realm portal stands centre; domain doors ring the hall. Directory returns you anywhere.`,
    domainDoors:(DOMAIN[god]||[]).map(([n,route])=>({name:n,route,type:'Domain door'}))};}
  if(floor>=44&&floor<=65)return{floor,name,group,kind:'world',accent:'#00ffff',
    sky:WORLD_WRAP[floor],ground:WORLD_WRAP[floor],centre:WORLD_WRAP[floor],border:WORLD_WRAP[floor],
    guide:GUIDES[floor%4],guideLine:`${name} floor. Step through the centre portal to enter the world itself.`,
    domainDoors:[]};
  return{floor,name,group,kind:floor===99?'flame':floor===100?'miles':floor>=66?'world':'suite',
    accent:floor===99?'#ff8c3a':floor===100?'#7ee0a3':'#ffaa00',
    sky:(GROWTH_WRAP[floor]||{}).sky||SUITE_WRAP[floor]||'/textures/god-planets/apollo-sky.jpg',
    ground:(GROWTH_WRAP[floor]||{}).ground||SUITE_WRAP[floor]||'/textures/god-planets/apollo-ground.jpg',
    centre:(GROWTH_WRAP[floor]||{}).centre||SUITE_WRAP[floor]||'/textures/god-planets/apollo-centrepiece.jpg',
    border:(GROWTH_WRAP[floor]||{}).border||'/textures/god-planets/apollo-border.jpg',
    guide:GUIDES[Math.abs(floor)%4],
    guideLine:floor===70?'Monsterverse floor — the Hollow Earth and its titans. Walk forward through the centre portal — boom, you are there.':floor>=66&&floor<=98?`${name} floor. Walk forward through the centre portal — boom, you are there.`
      :floor===100?"Miles' Planet. Top floor, inheritance floor. Content by Merlin."
      :floor===99?'Eternal Flame, crown hearth. Hub portal lives inside the flame.'
      :`${name}. Rooms ring the hall; directory returns you anywhere.`,
    domainDoors:[]};
}
// Portal frames for a hall: its own rooms first, domain doors
// added, deduped by route, capped — one hall, light shell.
export function hallPortals(floor,cap=12){
  const seen=new Set(),out=[];
  for(const r of [...roomsOnFloor(floor),...hallTheme(floor).domainDoors]){
    if(seen.has(r.route))continue;seen.add(r.route);out.push(r);if(out.length>=cap)break;}
  return out;
}
// Minimap points (hall-local, -30..30) for DOM minimap.
export function hallMinimap(floor){
  // Realm floors: minimap is the 24 god sections.
  if(isRealmFloor(floor))return sectionLayout(floor).flatMap((s)=>
    s.portals.slice(0,2).map((r)=>({name:`${r.name} · ${s.god} section`,route:r.route,x:r.x,z:r.z})));
  return hallPortals(floor).map((r,i)=>({name:r.name,route:r.route,
    x:-22+(i%6)*8.8,z:-14+Math.floor(i/6)*12}));
}
export const ONE_HALL_LAW='only current floor hall loads; portal-out only; dpr cap 1.25';
