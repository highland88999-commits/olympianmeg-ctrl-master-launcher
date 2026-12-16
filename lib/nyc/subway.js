// lib/nyc/subway.js — subway graph, Phase 0 data (plan §6).
// Graph first: stations are data nodes, services are ordered node
// lists with real trunk colours. This module is the map; riding is
// Phase 4 and builds on exactly this graph. Pure + node-testable.
//
// Scope honesty: the real system has 472 stations / 28 routes /
// 665 track-miles (NYC_RESEARCH). The graph below carries every
// Manhattan trunk station plus the outer-borough stations on those
// trunks, in real order with real names. The Phase 4 first-build
// set (~120-150 stations) is flagged built: every Manhattan station
// plus outer-borough express stops and line terminals; the rest
// exist as graph data so later phases extend without redesign.
// Staten Island has NO subway — its Staten Island Railway is a
// separate surface line here, labelled as itself, never "subway".
import { avenueX, boroughAt, broadwayXAtZ, streetZ, NYC_RESEARCH } from './geography.js';

export const TRUNK_COLOURS = Object.freeze({
  red: '#ee352e', green: '#00933c', purple: '#b933ad', blue: '#0039a6',
  orange: '#ff6319', yellow: '#fccc0a', brown: '#996633', grey: '#a7a9ac',
  lime: '#6cbe45', shuttle: '#808183',
});
export const SUBWAY_TOTALS = Object.freeze({
  stations: NYC_RESEARCH.subwayStations, routes: NYC_RESEARCH.subwayRoutes,
  trackMiles: NYC_RESEARCH.subwayTrackMiles, opened: 1904, runs247: true,
});

// Stop helpers. flags: 'x' express stop, 'e' elevated.
const M = (name, avenue, street, flags = '') => ({ name, x: avenueX(avenue), z: streetZ(street), borough: 'manhattan', flags });
const BW = (name, street, flags = '') => ({ name, x: broadwayXAtZ(streetZ(street)), z: streetZ(street), borough: 'manhattan', flags });
const P = (name, x, z, borough, flags = '') => ({ name, x, z, borough, flags });
// Outer-borough station runs distributed along a borough anchor line.
const spread = (names, from, to, borough, flags = '') => names.map((name, i) => {
  const t = names.length === 1 ? 0 : i / (names.length - 1);
  return { name, x: from[0] + (to[0] - from[0]) * t, z: from[1] + (to[1] - from[1]) * t, borough, flags };
});
const BK = 'brooklyn'; const QN = 'queens'; const BX = 'bronx'; const SI = 'staten-island'; const MN = 'manhattan';
const ATLANTIC = [655, 95]; // Atlantic Av-Barclays Center, Downtown Brooklyn

export const SUBWAY_LINES = Object.freeze([
  { id: '1', trunk: 'red', name: 'Broadway-7th Avenue local', stops: [
    P('South Ferry', 5, 238, MN), P('Rector St (7th Ave)', -70, 205, MN), P('WTC Cortlandt', -95, 165, MN),
    P('Chambers St (7th Ave)', -105, 120, MN), P('Franklin St', -100, 55, MN), M('Houston St (Varick)', '7th', 1),
    P('Christopher St', -125, streetZ(10), MN), M('14th St (7th Ave)', '7th', 14), M('18th St (7th Ave)', '7th', 18),
    M('23rd St (7th Ave)', '7th', 23), M('28th St (7th Ave)', '7th', 28), P('34th St-Penn Station', -128, streetZ(34), MN, 'x'),
    M('Times Sq-42nd St', '7th', 42, 'x'), M('50th St (Broadway)', '7th', 50), M('59th St-Columbus Circle', '8th', 59, 'x'),
    BW('66th St-Lincoln Center', 66), BW('72nd St (Broadway)', 72, 'x'), BW('79th St (Broadway)', 79),
    BW('86th St (Broadway)', 86), BW('96th St (Broadway)', 96, 'x'), BW('103rd St (Broadway)', 103),
    BW('110th St-Cathedral Pkwy', 110), BW('116th St-Columbia University', 116), BW('125th St (Broadway)', 125),
    BW('137th St-City College', 137), BW('145th St (Broadway)', 145), BW('157th St', 157),
    P('168th St-Washington Heights', -275, streetZ(168), MN), P('181st St (Broadway)', -282, streetZ(181), MN),
    P('191st St', -288, streetZ(191), MN), P('Dyckman St', -295, streetZ(200), MN, 'e'),
    P('207th St (Broadway)', -300, streetZ(207), MN, 'e'), P('215th St', -302, streetZ(215), BX, 'e'),
    P('225th St-Marble Hill', -305, streetZ(225), BX, 'e'), P('231st St', -308, streetZ(231), BX, 'e'),
    P('238th St', -310, streetZ(238), BX, 'e'), P('242nd St-Van Cortlandt Park', -312, streetZ(242), BX, 'e'),
  ] },
  { id: '2', trunk: 'red', name: 'Broadway-7th Avenue express', stops: [
    ...spread(['Flatbush Av-Brooklyn College', 'Beverley Rd', 'Newkirk Av (Nostrand)', 'Flatbush Av (IRT)', 'Winthrop St', 'Sterling St', 'President St', 'Franklin Av (IRT)', 'Bergen St (IRT)', 'Grand Army Plaza', 'Eastern Pkwy-Brooklyn Museum', 'Nostrand Av (IRT)'], [1080, 680], [720, 60], BK),
    P('Atlantic Av-Barclays Center', ...ATLANTIC, BK, 'x'), P('Borough Hall', 560, 120, BK, 'x'),
    P('Clark St', 470, 150, BK, 'x'), P('Wall St (7th Ave)', 60, 175, MN, 'x'), P('Fulton St', 45, 120, MN, 'x'),
    P('Park Place', -20, 135, MN), P('Chambers St (7th Ave)', -105, 120, MN, 'x'),
    M('14th St (7th Ave)', '7th', 14, 'x'), P('34th St-Penn Station', -128, streetZ(34), MN, 'x'),
    M('Times Sq-42nd St', '7th', 42, 'x'), BW('72nd St (Broadway)', 72, 'x'), BW('96th St (Broadway)', 96, 'x'),
    P('110th St-Central Park North', -60, streetZ(110), MN), P('116th St (Lenox)', -70, streetZ(116), MN),
    P('125th St (Lenox)', -75, streetZ(125), MN, 'x'), P('135th St (Lenox)', -80, streetZ(135), MN),
    P('149th St-Grand Concourse', -20, streetZ(149) - 260, BX, 'x'),
    ...spread(['3rd Av-149th St', 'Jackson Av', 'Prospect Av (IRT)', 'Intervale Av', 'Simpson St', 'Freeman St', '174th St (IRT)', 'West Farms Sq', 'Bronx Park East', 'Pelham Pkwy (IRT)', 'Allerton Av', 'Burke Av', 'Gun Hill Rd (IRT)', '219th St', '225th St (IRT)', '233rd St', 'Nereid Av', 'Wakefield-241st St'], [120, -4450], [680, -5650], BX, 'e'),
  ] },
  { id: '3', trunk: 'red', name: 'Broadway-7th Avenue express (Harlem)', stops: [
    ...spread(['New Lots Av', 'Van Siclen Av (IRT)', 'Pennsylvania Av', 'Junius St', 'Rockaway Av (IRT)', 'Saratoga Av', 'Sutter Av-Rutland Rd', 'Crown Heights-Utica Av', 'Kingston Av', 'Nostrand Av (IRT)'], [1450, 420], [720, 60], BK),
    P('Atlantic Av-Barclays Center', ...ATLANTIC, BK, 'x'), P('Borough Hall', 560, 120, BK, 'x'),
    P('Clark St', 470, 150, BK, 'x'), P('Wall St (7th Ave)', 60, 175, MN, 'x'), P('Fulton St', 45, 120, MN, 'x'),
    P('Park Place', -20, 135, MN), P('Chambers St (7th Ave)', -105, 120, MN, 'x'),
    M('14th St (7th Ave)', '7th', 14, 'x'), P('34th St-Penn Station', -128, streetZ(34), MN, 'x'),
    M('Times Sq-42nd St', '7th', 42, 'x'), BW('72nd St (Broadway)', 72, 'x'), BW('96th St (Broadway)', 96, 'x'),
    P('110th St-Central Park North', -60, streetZ(110), MN), P('116th St (Lenox)', -70, streetZ(116), MN),
    P('125th St (Lenox)', -75, streetZ(125), MN, 'x'), P('135th St (Lenox)', -80, streetZ(135), MN),
    P('145th St (Lenox)', -85, streetZ(145), MN), P('Harlem-148th St', -88, streetZ(148), MN),
  ] },
  { id: '4', trunk: 'green', name: 'Lexington Avenue express', stops: [
    ...spread(['Woodlawn', 'Mosholu Pkwy', 'Bedford Park Blvd (IRT)', 'Kingsbridge Rd (IRT)', 'Fordham Rd (IRT)', '183rd St (IRT)', 'Burnside Av', '176th St (IRT)', 'Mt Eden Av', '170th St (IRT)', '167th St (IRT)'], [260, -5250], [40, -4520], BX, 'e'),
    P('161st St-Yankee Stadium', -30, -4385, BX, 'xe'), P('149th St-Grand Concourse', -20, streetZ(149) - 260, BX, 'x'),
    P('138th St-Grand Concourse', 30, -4280, BX), M('125th St (Lexington)', 'Lexington', 125, 'x'),
    M('86th St (Lexington)', 'Lexington', 86, 'x'), M('59th St (Lexington)', 'Lexington', 59, 'x'),
    M('Grand Central-42nd St', 'Park', 42, 'x'), M('14th St-Union Square', 'Park', 14, 'x'),
    P('Brooklyn Bridge-City Hall', 120, 95, MN, 'x'), P('Fulton St', 45, 120, MN, 'x'),
    P('Wall St (Lexington)', 95, 180, MN, 'x'), P('Borough Hall', 560, 120, BK, 'x'),
    P('Atlantic Av-Barclays Center', ...ATLANTIC, BK, 'x'),
    ...spread(['Nevins St', 'Franklin Av (IRT)', 'Crown Heights-Utica Av'], [700, 70], [980, 180], BK),
  ] },
  { id: '5', trunk: 'green', name: 'Lexington Avenue express (Dyre)', stops: [
    ...spread(['Eastchester-Dyre Av', 'Baychester Av', 'Gun Hill Rd (Dyre)', 'Pelham Pkwy (Dyre)', 'Morris Park', '180th St (IRT)'], [900, -5450], [420, -4700], BX, 'e'),
    P('149th St-Grand Concourse', -20, streetZ(149) - 260, BX, 'x'), P('138th St-Grand Concourse', 30, -4280, BX),
    M('125th St (Lexington)', 'Lexington', 125, 'x'), M('86th St (Lexington)', 'Lexington', 86, 'x'),
    M('59th St (Lexington)', 'Lexington', 59, 'x'), M('Grand Central-42nd St', 'Park', 42, 'x'),
    M('14th St-Union Square', 'Park', 14, 'x'), P('Brooklyn Bridge-City Hall', 120, 95, MN, 'x'),
    P('Fulton St', 45, 120, MN, 'x'), P('Wall St (Lexington)', 95, 180, MN, 'x'),
    P('Borough Hall', 560, 120, BK, 'x'), P('Atlantic Av-Barclays Center', ...ATLANTIC, BK, 'x'),
    ...spread(['Church Av (IRT)', 'Flatbush Av-Brooklyn College'], [920, 480], [1080, 680], BK),
  ] },
  { id: '6', trunk: 'green', name: 'Lexington Avenue local', stops: [
    ...spread(['Pelham Bay Park', 'Buhre Av', 'Middletown Rd', 'Westchester Sq', 'Zerega Av', 'Castle Hill Av', 'Parkchester', 'St Lawrence Av', 'Morrison Av', 'Elder Av', 'Whitlock Av', 'Hunts Point Av', 'Longwood Av', 'E 149th St', 'E 143rd St', 'Cypress Av', 'Brook Av', '3rd Av-138th St'], [1050, -4750], [180, -4300], BX, 'e'),
    M('125th St (Lexington)', 'Lexington', 125, 'x'), M('116th St (Lexington)', 'Lexington', 116),
    M('110th St (Lexington)', 'Lexington', 110), M('103rd St (Lexington)', 'Lexington', 103),
    M('96th St (Lexington)', 'Lexington', 96), M('86th St (Lexington)', 'Lexington', 86, 'x'),
    M('77th St (Lexington)', 'Lexington', 77), M('68th St-Hunter College', 'Lexington', 68),
    M('59th St (Lexington)', 'Lexington', 59, 'x'), M('51st St (Lexington)', 'Lexington', 51),
    M('Grand Central-42nd St', 'Park', 42, 'x'), M('33rd St (Park)', 'Park', 33),
    M('28th St (Park)', 'Park', 28), M('23rd St (Park)', 'Park', 23),
    M('14th St-Union Square', 'Park', 14, 'x'), P('Bleecker St', 60, -40, MN),
    P('Brooklyn Bridge-City Hall', 120, 95, MN),
  ] },
  { id: '7', trunk: 'purple', name: 'Flushing line', stops: [
    ...spread(['Flushing-Main St', 'Mets-Willets Point', '111th St (Flushing)', '103rd St-Corona Plaza', 'Junction Blvd', '90th St-Elmhurst Av', '82nd St-Jackson Heights', '74th St-Broadway', '69th St (Flushing)', '61st St-Woodside', '52nd St (Flushing)', '46th St-Bliss St', '40th St-Lowery St', '33rd St-Rawson St'], [1580, -1420], [720, -1620], QN, 'e'),
    P('Queensboro Plaza', 620, -1600, QN, 'e'), P('Court Sq', 565, -1450, QN),
    P('Hunters Point Av', 545, -1330, QN), P('Vernon Blvd-Jackson Av', 520, -1240, QN),
    M('Grand Central-42nd St', 'Park', 42, 'x'), M('5th Av (42nd St)', '5th', 42),
    M('Times Sq-42nd St', '7th', 42, 'x'), P('34th St-Hudson Yards', -330, streetZ(34), MN),
  ] },
  { id: 'A', trunk: 'blue', name: '8th Avenue express', stops: [
    P('Inwood-207th St', -285, streetZ(207), MN, 'x'), P('190th St', -280, streetZ(190), MN),
    P('181st St (8th Ave)', -275, streetZ(181), MN), P('175th St', -272, streetZ(175), MN),
    P('168th St-Washington Heights', -275, streetZ(168), MN, 'x'), P('163rd St-Amsterdam Av', -240, streetZ(163), MN),
    P('155th St (8th Ave)', -225, streetZ(155), MN), P('145th St (8th Ave)', -215, streetZ(145), MN, 'x'),
    M('135th St (8th Ave)', '8th', 135), M('125th St (8th Ave)', '8th', 125, 'x'),
    M('116th St (8th Ave)', '8th', 116), M('110th St-Cathedral Pkwy', '8th', 110),
    M('103rd St (8th Ave)', '8th', 103), M('96th St (8th Ave)', '8th', 96),
    M('86th St (8th Ave)', '8th', 86), M('81st St-Museum of Natural History', '8th', 81),
    M('72nd St (8th Ave)', '8th', 72), M('59th St-Columbus Circle', '8th', 59, 'x'),
    M('50th St (8th Ave)', '8th', 50), M('42nd St-Port Authority', '8th', 42, 'x'),
    P('34th St-Penn Station', -128, streetZ(34), MN, 'x'), M('23rd St (8th Ave)', '8th', 23),
    M('14th St (8th Ave)', '8th', 14, 'x'), P('West 4th St', -95, -15, MN, 'x'),
    P('Canal St (8th Ave)', -70, 70, MN), P('Chambers St (8th Ave)', -55, 115, MN, 'x'),
    P('Fulton St', 45, 120, MN, 'x'), P('High St', 540, 60, BK), P('Jay St-MetroTech', 585, 105, BK, 'x'),
    P('Hoyt-Schermerhorn Sts', 680, 130, BK, 'x'),
    ...spread(['Nostrand Av (Fulton)', 'Kingston-Throop Avs', 'Utica Av (Fulton)', 'Ralph Av', 'Rockaway Av (Fulton)', 'Broadway Junction', 'Liberty Av', 'Van Siclen Av (Fulton)', 'Shepherd Av', 'Euclid Av'], [820, 160], [1420, 300], BK),
    ...spread(['Grant Av', '80th St (Liberty)', '88th St (Liberty)', 'Rockaway Blvd', '104th St (Liberty)', '111th St (Liberty)', 'Ozone Park-Lefferts Blvd'], [1460, 330], [1700, 520], QN, 'e'),
  ] },
  { id: 'A', trunk: 'blue', name: '8th Avenue express (Rockaway branch)', branchOf: 'A', stops: [
    P('Euclid Av', 1420, 300, BK, 'x'),
    ...spread(['Aqueduct-North Conduit Av', 'Aqueduct Racetrack', 'Howard Beach-JFK Airport', 'Broad Channel', 'Beach 67th St', 'Beach 60th St', 'Beach 44th St', 'Beach 36th St', 'Beach 25th St', 'Far Rockaway-Mott Av'], [1500, 560], [1780, 1300], QN, 'e'),
  ] },
  { id: 'C', trunk: 'blue', name: '8th Avenue local', stops: [
    P('168th St-Washington Heights', -275, streetZ(168), MN, 'x'), P('163rd St-Amsterdam Av', -240, streetZ(163), MN),
    P('155th St (8th Ave)', -225, streetZ(155), MN), P('145th St (8th Ave)', -215, streetZ(145), MN),
    M('135th St (8th Ave)', '8th', 135), M('125th St (8th Ave)', '8th', 125),
    M('116th St (8th Ave)', '8th', 116), M('110th St-Cathedral Pkwy', '8th', 110),
    M('103rd St (8th Ave)', '8th', 103), M('96th St (8th Ave)', '8th', 96),
    M('86th St (8th Ave)', '8th', 86), M('81st St-Museum of Natural History', '8th', 81),
    M('72nd St (8th Ave)', '8th', 72), M('59th St-Columbus Circle', '8th', 59),
    M('50th St (8th Ave)', '8th', 50), M('42nd St-Port Authority', '8th', 42),
    P('34th St-Penn Station', -128, streetZ(34), MN), M('23rd St (8th Ave)', '8th', 23),
    M('14th St (8th Ave)', '8th', 14), P('West 4th St', -95, -15, MN),
    P('Spring St (8th Ave)', -80, 25, MN), P('Canal St (8th Ave)', -70, 70, MN),
    P('Chambers St (8th Ave)', -55, 115, MN), P('Fulton St', 45, 120, MN),
    P('High St', 540, 60, BK), P('Jay St-MetroTech', 585, 105, BK),
    P('Hoyt-Schermerhorn Sts', 680, 130, BK),
    ...spread(['Lafayette Av', 'Clinton-Washington Avs (Fulton)', 'Franklin Av (Fulton)', 'Nostrand Av (Fulton)', 'Kingston-Throop Avs', 'Utica Av (Fulton)', 'Ralph Av', 'Rockaway Av (Fulton)', 'Broadway Junction', 'Liberty Av', 'Van Siclen Av (Fulton)', 'Shepherd Av', 'Euclid Av'], [740, 145], [1420, 300], BK),
  ] },
  { id: 'E', trunk: 'blue', name: '8th Avenue local (Queens)', stops: [
    ...spread(['Jamaica Center-Parsons/Archer', 'Sutphin Blvd-Archer Av', 'Jamaica-Van Wyck', 'Briarwood', 'Kew Gardens-Union Tpke', '75th Av', 'Forest Hills-71st Av', '67th Av', '63rd Dr-Rego Park', 'Woodhaven Blvd (Queens Blvd)', 'Grand Av-Newtown', 'Elmhurst Av', 'Jackson Heights-Roosevelt Av', '65th St (Queens Blvd)', 'Northern Blvd', '46th St (Queens Blvd)', 'Steinway St', '36th St (Queens Blvd)'], [1780, -820], [760, -1180], QN),
    P('Queens Plaza', 620, -1240, QN, 'x'), P('Court Sq', 565, -1450, QN),
    M('Lexington Av/53rd St', 'Lexington', 53, 'x'), M('5th Av/53rd St', '5th', 53),
    M('7th Av (53rd St)', '7th', 53), M('50th St (8th Ave)', '8th', 50),
    M('42nd St-Port Authority', '8th', 42, 'x'), P('34th St-Penn Station', -128, streetZ(34), MN, 'x'),
    M('23rd St (8th Ave)', '8th', 23), M('14th St (8th Ave)', '8th', 14, 'x'),
    P('West 4th St', -95, -15, MN, 'x'), P('Spring St (8th Ave)', -80, 25, MN),
    P('Canal St (8th Ave)', -70, 70, MN), P('Chambers St (8th Ave)', -55, 115, MN, 'x'),
    P('World Trade Center', -105, 150, MN),
  ] },
  { id: 'B', trunk: 'orange', name: '6th Avenue express (Brighton)', stops: [
    ...spread(['Bedford Park Blvd (IND)', 'Kingsbridge Rd (IND)', 'Fordham Rd (IND)', '182nd-183rd Sts', 'Tremont Av', '174th-175th Sts', '170th St (IND)', '167th St (IND)', '161st St-Yankee Stadium'], [-60, -5050], [-30, -4385], BX),
    P('155th St (8th Ave)', -225, streetZ(155), MN), P('145th St (8th Ave)', -215, streetZ(145), MN, 'x'),
    M('135th St (8th Ave)', '8th', 135), M('125th St (8th Ave)', '8th', 125, 'x'),
    M('116th St (8th Ave)', '8th', 116), M('110th St-Cathedral Pkwy', '8th', 110),
    M('103rd St (8th Ave)', '8th', 103), M('96th St (8th Ave)', '8th', 96),
    M('86th St (8th Ave)', '8th', 86), M('81st St-Museum of Natural History', '8th', 81),
    M('72nd St (8th Ave)', '8th', 72), M('59th St-Columbus Circle', '8th', 59, 'x'),
    M('7th Av (53rd St)', '7th', 53, 'x'), M('47th-50th Sts-Rockefeller Center', '6th', 49, 'x'),
    M('42nd St-Bryant Park', '6th', 42, 'x'), M('34th St-Herald Square', '6th', 34, 'x'),
    M('23rd St (6th Ave)', '6th', 23), M('14th St (6th Ave)', '6th', 14, 'x'),
    P('West 4th St', -95, -15, MN, 'x'), P('Broadway-Lafayette St', 30, -25, MN, 'x'),
    P('Grand St (6th Ave)', 85, 45, MN), P('DeKalb Av', 625, 80, BK, 'x'),
    P('Atlantic Av-Barclays Center', ...ATLANTIC, BK, 'x'),
    ...spread(['7th Av (Brighton)', 'Prospect Park', 'Parkside Av', 'Church Av (Brighton)', 'Beverly Rd (Brighton)', 'Cortelyou Rd', 'Newkirk Plaza', 'Avenue H', 'Avenue J', 'Avenue M', 'Kings Highway (Brighton)', 'Avenue U (Brighton)', 'Neck Rd', 'Sheepshead Bay', 'Brighton Beach'], [700, 150], [980, 1010], BK, 'e'),
  ] },
  { id: 'D', trunk: 'orange', name: '6th Avenue express (West End)', stops: [
    ...spread(['Norwood-205th St', 'Bedford Park Blvd (IND)', 'Kingsbridge Rd (IND)', 'Fordham Rd (IND)', '182nd-183rd Sts', 'Tremont Av', '174th-175th Sts', '170th St (IND)', '167th St (IND)'], [60, -5350], [-25, -4450], BX),
    P('161st St-Yankee Stadium', -30, -4385, BX, 'x'), P('155th St (8th Ave)', -225, streetZ(155), MN),
    P('145th St (8th Ave)', -215, streetZ(145), MN, 'x'), M('125th St (8th Ave)', '8th', 125, 'x'),
    M('59th St-Columbus Circle', '8th', 59, 'x'), M('7th Av (53rd St)', '7th', 53, 'x'),
    M('47th-50th Sts-Rockefeller Center', '6th', 49, 'x'), M('42nd St-Bryant Park', '6th', 42, 'x'),
    M('34th St-Herald Square', '6th', 34, 'x'), M('23rd St (6th Ave)', '6th', 23),
    M('14th St (6th Ave)', '6th', 14, 'x'), P('West 4th St', -95, -15, MN, 'x'),
    P('Broadway-Lafayette St', 30, -25, MN, 'x'), P('Grand St (6th Ave)', 85, 45, MN),
    P('DeKalb Av', 625, 80, BK, 'x'), P('Atlantic Av-Barclays Center', ...ATLANTIC, BK, 'x'),
    ...spread(['36th St (4th Ave)', '9th Av (West End)', 'Fort Hamilton Pkwy (West End)', '50th St (West End)', '55th St (West End)', '62nd St (West End)', '71st St (West End)', '79th St (West End)', '18th Av (West End)', '20th Av (West End)', 'Bay Parkway (West End)', '25th Av', 'Bay 50th St', 'Coney Island-Stillwell Av'], [620, 300], [790, 1080], BK, 'e'),
  ] },
  { id: 'F', trunk: 'orange', name: '6th Avenue local (Culver)', stops: [
    ...spread(['Jamaica-179th St', '169th St', 'Parsons Blvd', 'Sutphin Blvd (Hillside)', 'Briarwood', 'Kew Gardens-Union Tpke', '75th Av', 'Forest Hills-71st Av', '67th Av', '63rd Dr-Rego Park', 'Woodhaven Blvd (Queens Blvd)', 'Grand Av-Newtown', 'Elmhurst Av', 'Jackson Heights-Roosevelt Av', '65th St (Queens Blvd)', 'Northern Blvd', '46th St (Queens Blvd)', 'Steinway St', '36th St (Queens Blvd)'], [1820, -760], [760, -1180], QN),
    P('21st St-Queensbridge', 600, -1180, QN), P('Roosevelt Island', 470, -1240, MN),
    M('Lexington Av/63rd St', 'Lexington', 63), M('57th St (6th Ave)', '6th', 57),
    M('47th-50th Sts-Rockefeller Center', '6th', 49, 'x'), M('42nd St-Bryant Park', '6th', 42, 'x'),
    M('34th St-Herald Square', '6th', 34, 'x'), M('23rd St (6th Ave)', '6th', 23),
    M('14th St (6th Ave)', '6th', 14, 'x'), P('West 4th St', -95, -15, MN, 'x'),
    P('Broadway-Lafayette St', 30, -25, MN, 'x'), P('Delancey St-Essex St', 170, -5, MN),
    P('East Broadway', 210, 55, MN), P('York St', 500, -30, BK), P('Jay St-MetroTech', 585, 105, BK, 'x'),
    P('Bergen St (Culver)', 650, 210, BK), P('Carroll St', 635, 290, BK),
    ...spread(['Smith-9th Sts', '4th Av-9th St', '7th Av (Culver)', '15th St-Prospect Park', 'Fort Hamilton Pkwy (Culver)', 'Church Av (Culver)', 'Ditmas Av', '18th Av (Culver)', 'Avenue I', 'Bay Parkway (Culver)', 'Avenue N', 'Avenue P', 'Kings Highway (Culver)', 'Avenue U (Culver)', 'Avenue X', 'Neptune Av', 'West 8th St', 'Coney Island-Stillwell Av'], [600, 360], [790, 1080], BK, 'e'),
  ] },
  { id: 'M', trunk: 'orange', name: '6th Avenue local (Myrtle)', stops: [
    ...spread(['Forest Hills-71st Av', '67th Av', '63rd Dr-Rego Park', 'Woodhaven Blvd (Queens Blvd)', 'Grand Av-Newtown', 'Elmhurst Av', 'Jackson Heights-Roosevelt Av', '65th St (Queens Blvd)', 'Northern Blvd', '46th St (Queens Blvd)', 'Steinway St', '36th St (Queens Blvd)'], [1250, -1020], [760, -1180], QN),
    P('Queens Plaza', 620, -1240, QN, 'x'), P('Court Sq', 565, -1450, QN),
    M('Lexington Av/53rd St', 'Lexington', 53, 'x'), M('5th Av/53rd St', '5th', 53),
    M('47th-50th Sts-Rockefeller Center', '6th', 49, 'x'), M('42nd St-Bryant Park', '6th', 42, 'x'),
    M('34th St-Herald Square', '6th', 34, 'x'), M('23rd St (6th Ave)', '6th', 23),
    M('14th St (6th Ave)', '6th', 14, 'x'), P('West 4th St', -95, -15, MN, 'x'),
    P('Broadway-Lafayette St', 30, -25, MN, 'x'), P('Delancey St-Essex St', 170, -5, MN),
    ...spread(['Marcy Av', 'Hewes St', 'Lorimer St (Broadway)', 'Flushing Av (Broadway)', 'Myrtle Av-Broadway', 'Central Av', 'Knickerbocker Av', 'Seneca Av', 'Forest Av', 'Fresh Pond Rd', 'Middle Village-Metropolitan Av'], [520, -170], [1180, -260], BK, 'e'),
  ] },
  { id: 'N', trunk: 'yellow', name: 'Broadway express (Astoria-Sea Beach)', stops: [
    ...spread(['Astoria-Ditmars Blvd', 'Astoria Blvd', '30th Av', 'Broadway (Astoria)', '36th Av', '39th Av-Dutch Kills'], [820, -1900], [640, -1680], QN, 'e'),
    P('Queensboro Plaza', 620, -1600, QN, 'e'), M('Lexington Av/59th St', 'Lexington', 59, 'x'),
    M('5th Av/59th St', '5th', 59), M('57th St-7th Av', '7th', 57), M('49th St (Broadway)', '7th', 49),
    M('Times Sq-42nd St', '7th', 42, 'x'), M('34th St-Herald Square', '6th', 34, 'x'),
    M('23rd St (Broadway)', '5th', 23), M('14th St-Union Square', 'Park', 14, 'x'),
    P('8th St-NYU', 10, streetZ(8), MN), P('Canal St (Broadway)', 45, 70, MN, 'x'),
    P('City Hall (Broadway)', 85, 130, MN), P('Cortlandt St (Broadway)', -20, 160, MN),
    P('Rector St (Broadway)', -35, 200, MN), P('Whitehall St-South Ferry', 15, 232, MN),
    P('Court St', 565, 145, BK), P('Jay St-MetroTech', 585, 105, BK, 'x'),
    P('DeKalb Av', 625, 80, BK, 'x'), P('Atlantic Av-Barclays Center', ...ATLANTIC, BK, 'x'),
    ...spread(['Union St (4th Ave)', '4th Av-9th St', 'Prospect Av (4th Ave)', '25th St (4th Ave)', '36th St (4th Ave)', '45th St (4th Ave)', '53rd St (4th Ave)', '59th St (4th Ave)', '8th Av (Sea Beach)', 'Fort Hamilton Pkwy (Sea Beach)', 'New Utrecht Av', '18th Av (Sea Beach)', '20th Av (Sea Beach)', 'Bay Parkway (Sea Beach)', 'Kings Highway (Sea Beach)', 'Avenue U (Sea Beach)', '86th St (Sea Beach)', 'Coney Island-Stillwell Av'], [620, 160], [790, 1080], BK, 'e'),
  ] },
  { id: 'Q', trunk: 'yellow', name: 'Broadway express (2nd Ave-Brighton)', stops: [
    M('96th St (2nd Ave)', '2nd', 96), M('86th St (2nd Ave)', '2nd', 86), M('72nd St (2nd Ave)', '2nd', 72),
    M('Lexington Av/59th St', 'Lexington', 59, 'x'), M('5th Av/59th St', '5th', 59),
    M('57th St-7th Av', '7th', 57), M('49th St (Broadway)', '7th', 49),
    M('Times Sq-42nd St', '7th', 42, 'x'), M('34th St-Herald Square', '6th', 34, 'x'),
    M('23rd St (Broadway)', '5th', 23), M('14th St-Union Square', 'Park', 14, 'x'),
    P('8th St-NYU', 10, streetZ(8), MN), P('Canal St (Broadway)', 45, 70, MN, 'x'),
    P('DeKalb Av', 625, 80, BK, 'x'), P('Atlantic Av-Barclays Center', ...ATLANTIC, BK, 'x'),
    ...spread(['7th Av (Brighton)', 'Prospect Park', 'Parkside Av', 'Church Av (Brighton)', 'Beverly Rd (Brighton)', 'Cortelyou Rd', 'Newkirk Plaza', 'Avenue H', 'Avenue J', 'Avenue M', 'Kings Highway (Brighton)', 'Avenue U (Brighton)', 'Neck Rd', 'Sheepshead Bay', 'Brighton Beach', 'Ocean Pkwy', 'West 8th St', 'Coney Island-Stillwell Av'], [700, 150], [790, 1080], BK, 'e'),
  ] },
  { id: 'R', trunk: 'yellow', name: 'Broadway local (Queens-Bay Ridge)', stops: [
    ...spread(['Forest Hills-71st Av', '67th Av', '63rd Dr-Rego Park', 'Woodhaven Blvd (Queens Blvd)', 'Grand Av-Newtown', 'Elmhurst Av', 'Jackson Heights-Roosevelt Av', '65th St (Queens Blvd)', 'Northern Blvd', '46th St (Queens Blvd)', 'Steinway St', '36th St (Queens Blvd)'], [1250, -1020], [760, -1180], QN),
    P('Queens Plaza', 620, -1240, QN, 'x'), M('Lexington Av/59th St', 'Lexington', 59, 'x'),
    M('5th Av/59th St', '5th', 59), M('57th St-7th Av', '7th', 57), M('49th St (Broadway)', '7th', 49),
    M('Times Sq-42nd St', '7th', 42, 'x'), M('34th St-Herald Square', '6th', 34, 'x'),
    M('23rd St (Broadway)', '5th', 23), M('14th St-Union Square', 'Park', 14, 'x'),
    P('8th St-NYU', 10, streetZ(8), MN), P('Canal St (Broadway)', 45, 70, MN),
    P('City Hall (Broadway)', 85, 130, MN), P('Cortlandt St (Broadway)', -20, 160, MN),
    P('Rector St (Broadway)', -35, 200, MN), P('Whitehall St-South Ferry', 15, 232, MN),
    P('Court St', 565, 145, BK), P('Jay St-MetroTech', 585, 105, BK),
    P('DeKalb Av', 625, 80, BK), P('Atlantic Av-Barclays Center', ...ATLANTIC, BK),
    ...spread(['Union St (4th Ave)', '4th Av-9th St', 'Prospect Av (4th Ave)', '25th St (4th Ave)', '36th St (4th Ave)', '45th St (4th Ave)', '53rd St (4th Ave)', '59th St (4th Ave)', 'Bay Ridge Av', '77th St (4th Ave)', '86th St (4th Ave)', '95th St-Bay Ridge'], [620, 160], [545, 790], BK),
  ] },
  { id: 'W', trunk: 'yellow', name: 'Broadway local (Astoria)', stops: [
    ...spread(['Astoria-Ditmars Blvd', 'Astoria Blvd', '30th Av', 'Broadway (Astoria)', '36th Av', '39th Av-Dutch Kills'], [820, -1900], [640, -1680], QN, 'e'),
    P('Queensboro Plaza', 620, -1600, QN, 'e'), M('Lexington Av/59th St', 'Lexington', 59, 'x'),
    M('5th Av/59th St', '5th', 59), M('57th St-7th Av', '7th', 57), M('49th St (Broadway)', '7th', 49),
    M('Times Sq-42nd St', '7th', 42, 'x'), M('34th St-Herald Square', '6th', 34, 'x'),
    M('23rd St (Broadway)', '5th', 23), M('14th St-Union Square', 'Park', 14, 'x'),
    P('8th St-NYU', 10, streetZ(8), MN), P('Canal St (Broadway)', 45, 70, MN),
    P('City Hall (Broadway)', 85, 130, MN), P('Cortlandt St (Broadway)', -20, 160, MN),
    P('Rector St (Broadway)', -35, 200, MN), P('Whitehall St-South Ferry', 15, 232, MN),
  ] },
  { id: 'J', trunk: 'brown', name: 'Nassau Street local (Jamaica)', stops: [
    ...spread(['Jamaica Center-Parsons/Archer', 'Sutphin Blvd-Archer Av', '121st St (Jamaica)', '111th St (Jamaica)', '104th St (Jamaica)', 'Woodhaven Blvd (Jamaica)', '85th St-Forest Pkwy', '75th St-Elderts Lane', 'Cypress Hills', 'Crescent St', 'Norwood Av', 'Cleveland St', 'Van Siclen Av (Jamaica)', 'Alabama Av', 'Broadway Junction', 'Chauncey St', 'Halsey St (Broadway)', 'Gates Av', 'Kosciuszko St', 'Myrtle Av-Broadway', 'Flushing Av (Broadway)', 'Lorimer St (Broadway)', 'Hewes St', 'Marcy Av'], [1780, -700], [520, -170], BK, 'e'),
    P('Delancey St-Essex St', 170, -5, MN), P('Bowery', 95, 30, MN),
    P('Canal St (Nassau)', 70, 75, MN), P('Chambers St (Nassau)', 75, 110, MN),
    P('Fulton St', 45, 120, MN), P('Broad St', 70, 195, MN),
  ] },
  { id: 'Z', trunk: 'brown', name: 'Nassau Street skip-stop', stops: [
    ...spread(['Jamaica Center-Parsons/Archer', 'Sutphin Blvd-Archer Av', '121st St (Jamaica)', '111th St (Jamaica)', 'Woodhaven Blvd (Jamaica)', 'Cypress Hills', 'Van Siclen Av (Jamaica)', 'Alabama Av', 'Broadway Junction', 'Chauncey St', 'Gates Av', 'Myrtle Av-Broadway', 'Flushing Av (Broadway)', 'Marcy Av'], [1780, -700], [520, -170], BK, 'e'),
    P('Delancey St-Essex St', 170, -5, MN), P('Bowery', 95, 30, MN),
    P('Canal St (Nassau)', 70, 75, MN), P('Chambers St (Nassau)', 75, 110, MN),
    P('Fulton St', 45, 120, MN), P('Broad St', 70, 195, MN),
  ] },
  { id: 'L', trunk: 'grey', name: 'Canarsie line', stops: [
    M('8th Av (14th St)', '8th', 14), M('6th Av (14th St)', '6th', 14),
    M('14th St-Union Square', 'Park', 14, 'x'), M('3rd Av (14th St)', '3rd', 14),
    M('1st Av (14th St)', '1st', 14),
    ...spread(['Bedford Av', 'Lorimer St (Canarsie)', 'Graham Av', 'Grand St (Canarsie)', 'Montrose Av', 'Morgan Av', 'Jefferson St', 'DeKalb Av (Canarsie)', 'Myrtle-Wyckoff Avs', 'Halsey St (Canarsie)', 'Wilson Av', 'Bushwick Av-Aberdeen St', 'Broadway Junction', 'Atlantic Av (Canarsie)', 'Sutter Av (Canarsie)', 'New Lots Av (Canarsie)', 'East 105th St', 'Canarsie-Rockaway Pkwy'], [540, -360], [1380, 540], BK, 'e'),
  ] },
  { id: 'G', trunk: 'lime', name: 'Crosstown line (never Manhattan)', stops: [
    P('Court Sq', 565, -1450, QN), P('21st St (Crosstown)', 580, -1280, QN),
    ...spread(['Greenpoint Av', 'Nassau Av', 'Metropolitan Av', 'Broadway (Crosstown)', 'Flushing Av (Crosstown)', 'Myrtle-Willoughby Avs', 'Bedford-Nostrand Avs', 'Classon Av', 'Clinton-Washington Avs (Crosstown)', 'Fulton St (Crosstown)'], [620, -980], [700, 150], BK),
    P('Hoyt-Schermerhorn Sts', 680, 130, BK), P('Bergen St (Culver)', 650, 210, BK),
    P('Carroll St', 635, 290, BK),
    ...spread(['Smith-9th Sts', '4th Av-9th St', '7th Av (Culver)', '15th St-Prospect Park', 'Fort Hamilton Pkwy (Culver)', 'Church Av (Culver)'], [600, 360], [760, 560], BK, 'e'),
  ] },
  { id: 'S', trunk: 'shuttle', name: '42nd Street Shuttle', stops: [
    M('Times Sq-42nd St', '7th', 42, 'x'), M('Grand Central-42nd St', 'Park', 42, 'x'),
  ] },
  { id: 'S', trunk: 'shuttle', name: 'Franklin Avenue Shuttle', branchOf: 'S', stops: [
    P('Prospect Park', 720, 180, BK), P('Botanic Garden', 760, 120, BK),
    P('Park Place (Franklin)', 790, 60, BK), P('Franklin Av (Fulton)', 800, 10, BK),
  ] },
  { id: 'S', trunk: 'shuttle', name: 'Rockaway Park Shuttle', branchOf: 'S', stops: [
    ...spread(['Broad Channel', 'Beach 90th St', 'Beach 98th St', 'Beach 105th St', 'Rockaway Park-Beach 116th St'], [1620, 900], [1450, 1220], QN, 'e'),
  ] },
]);

// Staten Island Railway — surface railway, NOT subway (plan §6).
export const SIR_LINE = Object.freeze({
  id: 'SIR', trunk: 'blue', name: 'Staten Island Railway', isSubway: false,
  stops: spread(['St. George', 'Tompkinsville', 'Stapleton', 'Clifton', 'Grasmere', 'Old Town', 'Dongan Hills', 'Jefferson Av', 'Grant City', 'New Dorp', 'Oakwood Heights', 'Bay Terrace', 'Great Kills', 'Eltingville', 'Annadale', 'Huguenot', 'Prince\'s Bay', 'Pleasant Plains', 'Richmond Valley', 'Arthur Kill', 'Tottenville'],
    [-515, 705], [-880, 1620], SI, 'e'),
});

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Merged station nodes: same name = same station complex, services
// accumulate. Position is the first-seen stop (complexes sit within
// a block of each other at mirror scale).
function buildGraph() {
  const nodes = new Map(); const edges = [];
  const addLine = (line, isSubway) => {
    let prev = null;
    line.stops.forEach((stop, stopIndex) => {
      const id = slug(stop.name);
      if (!nodes.has(id)) {
        nodes.set(id, {
          id, name: stop.name, x: stop.x, z: stop.z,
          borough: stop.borough || boroughAt(stop.x, stop.z),
          services: [], express: false, elevated: false, terminal: false,
          isSubway, built: false,
        });
      }
      const node = nodes.get(id);
      if (!node.services.includes(line.id)) node.services.push(line.id);
      if (stop.flags.includes('x')) node.express = true;
      if (stop.flags.includes('e')) node.elevated = true;
      if (stopIndex === 0 || stopIndex === line.stops.length - 1) node.terminal = true;
      if (prev && prev !== id) {
        const a = nodes.get(prev);
        edges.push({ from: prev, to: id, service: line.id, trunk: line.trunk, distanceM: Math.hypot(node.x - a.x, node.z - a.z) });
      }
      prev = id;
    });
  };
  for (const line of SUBWAY_LINES) addLine(line, true);
  addLine(SIR_LINE, false);
  for (const node of nodes.values())
    node.built = node.isSubway && (node.borough === 'manhattan' || node.express || node.terminal);
  return { nodes: [...nodes.values()], edges };
}
export const SUBWAY_GRAPH = buildGraph();
export const SUBWAY_STATIONS = Object.freeze(SUBWAY_GRAPH.nodes.filter((n) => n.isSubway));
export const stationByName = (name) => SUBWAY_GRAPH.nodes.find((n) => n.name === name) || null;
export const builtStations = () => SUBWAY_STATIONS.filter((n) => n.built);
export const stationsInBorough = (borough) => SUBWAY_STATIONS.filter((n) => n.borough === borough);
export const nearestStation = (x, z) => SUBWAY_STATIONS.reduce((best, n) => {
  const d = Math.hypot(n.x - x, n.z - z);
  return !best || d < best.distanceM ? { station: n, distanceM: d } : best;
}, null);

// Fewest-stops path over the graph (transfers free at complexes).
// Returns station names, or null when unreachable.
export function subwayPath(fromName, toName) {
  const from = stationByName(fromName); const to = stationByName(toName);
  if (!from || !to) return null;
  const adj = new Map();
  for (const e of SUBWAY_GRAPH.edges) {
    if (!adj.has(e.from)) adj.set(e.from, []);
    if (!adj.has(e.to)) adj.set(e.to, []);
    adj.get(e.from).push(e.to); adj.get(e.to).push(e.from);
  }
  const prev = new Map([[from.id, null]]); const queue = [from.id];
  while (queue.length) {
    const id = queue.shift();
    if (id === to.id) break;
    for (const next of adj.get(id) || []) if (!prev.has(next)) { prev.set(next, id); queue.push(next); }
  }
  if (!prev.has(to.id)) return null;
  const byId = new Map(SUBWAY_GRAPH.nodes.map((n) => [n.id, n.name]));
  const path = []; let cur = to.id;
  while (cur) { path.unshift(byId.get(cur)); cur = prev.get(cur); }
  return path;
}
