// lib/renewal/subprocesses.js — the subprocesses inside each Renewal
// part (Merlin, Dec 22 2026: "the actual extraction of the landfills,
// the factory that makes the car, the car itself").
//
// Every part is broken into its working subprocess stages: what
// happens, in what order, with what machine, and what comes out.
// The 3D scene builds these as animated machinery in each focused
// world (excavators digging benches, sorting belts diverting,
// assembly robots, the car on the line and on the test loop,
// purifier units through QC, freight loading, remote smelt pour).
// Honest status unchanged: digital working model, labelled
// simulation counters, physical plant not built yet. Throughput
// figures are design targets for Merlin to ratify, never measured.

export const SUBPROCESSES = {
  1: [ // Outdoor air purifiers — purifier factory + field cycle
    { name: 'Frame + tensegrity build', machine: 'Factory jig + tensioning rig', detail: 'Aluminium frame and Tension-Node members assembled, cables tensioned, perforated panels fitted.', out: 'Tower skeleton' },
    { name: 'Filter column fit', machine: 'Assembly line station 2', detail: 'Washable pre-filter, ozone-free ionizer, HEPA H14 + activated carbon, optional UV-C fitted in order.', out: 'Four-stage column' },
    { name: 'Fan + power fit', machine: 'Assembly line station 3', detail: '360° base intake fan, motor, controls, optional solar + battery wired and sealed IP65.', out: 'Complete unit' },
    { name: 'Airflow QC', machine: 'Test chamber', detail: 'Every unit runs the chamber: airflow, pressure drop, ionizer output and seal checked before it may ship.', out: 'Passed / rework' },
    { name: 'Ship + install', machine: 'Shipping dock → site crew', detail: 'Unit freighted to site, founded, levelled, powered, registered in Tracking (part 2) on day one.', out: 'Live installation' },
    { name: 'Filter + service cycle', machine: 'Tracked service crew', detail: 'Dirty air in at the base, clean air out the top; pre-filter monthly, main filters swapped 6–12 months, spent filters freighted to Mordor.', out: 'Clean air + spent filters' },
  ],
  2: [ // Installation tracking
    { name: 'Unit identity issued', machine: 'Factory registry', detail: 'Serial, model, configuration and build record created the day the unit leaves the factory.', out: 'Registered unit' },
    { name: 'Install recorded', machine: 'Site crew + registry', detail: 'Location, owner, installer, foundation and power source logged at installation.', out: 'Live node on globe' },
    { name: 'Health telemetry', machine: 'Unit sensors (simulated)', detail: 'Airflow, filter pressure drop, fan state and cleaned-air total reported on a cycle.', out: 'Health record' },
    { name: 'Alert before failure', machine: 'Registry rules', detail: 'Filter-life and fault thresholds raise a service alert before the unit stops cleaning.', out: 'Service ticket' },
    { name: 'Service dispatched + logged', machine: 'Routing + ledger', detail: 'Nearest crew routed with the right filter kit; swap, readings and next due date written to the ledger.', out: 'Closed ticket' },
  ],
  3: [ // Aetheris business — factory, shipping, money
    { name: 'Production planning', machine: 'Factory hall', detail: 'Purifier and Aura Genesis lines scheduled against orders, service contracts and chain funding.', out: 'Build schedule' },
    { name: 'Materials in', machine: 'Receiving dock', detail: 'Filtration media, metals, fans, electronics, solar and batteries received, checked, stored.', out: 'Stocked line' },
    { name: 'Build + QC', machine: 'Two assembly lines', detail: 'Purifiers and cars built side by side; nothing ships without its QC gate.', out: 'Finished units' },
    { name: 'Shipping routes out', machine: 'Yard, trucks, port', detail: 'Units to installation sites, cars to owners and Atlantis dock, waste freight to Mordor, megablocks to Atlantis.', out: 'Delivered freight' },
    { name: 'Service revenue', machine: 'Ledger tower', detail: 'Install + service contracts pay for the next part of the chain; terms are Merlin’s to ratify.', out: 'Chain funding' },
  ],
  4: [ // Aura Genesis — factory that makes the car + the car itself
    { name: 'Chassis + body shell', machine: 'Assembly line station 1', detail: 'Lightweight chassis laid, body shell fitted, wind-streaming tunnels formed through the body.', out: 'Rolling shell' },
    { name: 'Solar skin + turbines', machine: 'Assembly line station 2', detail: 'Solar skin bonded over the shell; ram-air turbines seated in the tunnels so moving air spins them.', out: 'Energy skin' },
    { name: 'Tank + drive fit', machine: 'Assembly line station 3', detail: 'Compressed-air tank, electric drive motor, controls and safety valves fitted; no combustion engine anywhere.', out: 'Complete car' },
    { name: 'Charge + energy-balance test', machine: 'Charge dock + test bench', detail: 'Tank charged, solar/turbine recovery measured against drive draw. Archive numbers do not close yet — this bench is where that gets proven or fixed.', out: 'Measured balance' },
    { name: 'Test-loop drive', machine: 'Loop track', detail: 'The car itself drives the loop: turbines spin up with speed, solar skin feeds the pack, handling and braking checked.', out: 'Road-ready prototype' },
    { name: 'Ship + service', machine: 'Shipping dock', detail: 'Finished cars freighted to owners and the Atlantis dock; tank refill and service on a tracked cycle.', out: 'Delivered car' },
  ],
  5: [ // Land/water waste extraction — the actual landfill extraction
    { name: 'Landfill bench excavation', machine: 'Excavators on terraces', detail: 'The landfill is cut in benches, layer by layer, so nothing collapses and every load is characterised before it moves. Gas and leachate captured at the face.', out: 'Raw excavated waste' },
    { name: 'Screen + shred', machine: 'Trommel screen line', detail: 'Oversize pulled, fines screened out, the rest shredded to a sortable size. Soil-like fines tested before any reuse.', out: 'Sized stream' },
    { name: 'Sort + recover first', machine: 'Magnet, eddy-current, optical sorters', detail: 'Steel by magnet, aluminium by eddy current, plastics/glass/paper by optical sorting and air jets. Recovered material goes back to the factory — never melted unsorted.', out: 'Recovered materials' },
    { name: 'Hazard removal', machine: 'Sealed hazard bay', detail: 'Batteries, mercury, chemicals and sharps pulled by sensor and hand-check into sealed containers. Mercury out before any heat, ever.', out: 'Sealed hazards' },
    { name: 'Water extraction', machine: 'Skimmer fleet + barges', detail: 'River and ocean skimmers sweep floating waste, booms corral it, barges lift and drain it into the same sorting line.', out: 'Drained marine waste' },
    { name: 'Wash + compress bales', machine: 'Wash line + bale press', detail: 'Sorted residue washed, dried and compressed into dense wrapped bales — one bale, one manifest, one destination.', out: 'Manifested bales' },
    { name: 'Freight to Mordor', machine: 'Rail spur + freight dock', detail: 'Bales loaded by manifest and freighted to Mordor intake; recovered material freighted to the factory.', out: 'Freight out' },
  ],
  6: [ // Mordor — remote smelting stages, no employees on site
    { name: 'Freight intake + weigh', machine: 'The Maw port + silos', detail: 'Bales arrive by ship/rail, weighed and checked against manifest, stored in intake silos. Remote cranes only.', out: 'Verified feed' },
    { name: 'Pelletize feed', machine: 'Pellet line', detail: 'Sorted feed shredded and pelletized to ~5 mm so the kilns get a uniform, known input — feed discipline is law.', out: 'Uniform pellets' },
    { name: 'Remote smelt', machine: 'Closed-skull caldera, drones only', detail: 'Oxygen-starved gasifier + electric/plasma vitrifier at 1,450–1,600 °C. No employees on site: remote operation, autonomous shutdown, no water beside the molten bath.', out: 'Molten Karbonite' },
    { name: 'Filter exhaust through canopy', machine: 'Air purifiers on top', detail: 'Exhaust is captured by the filtration canopy and pushed through the purifier ring — clean air out above, nothing raw, ever.', out: 'Clean air' },
    { name: 'Cast megablocks', machine: 'Hex mould line', detail: 'Melt cast into hex megablocks with basalt matrix; every block numbered to its feed batch.', out: 'Cast blocks' },
    { name: 'Cool + inspect', machine: 'Seawater drydocks + scanners', detail: 'Blocks cooled in the drydocks, scanned and weighed; density target ~950 kg/m³ so Atlantis blocks float their share.', out: 'Passed blocks' },
    { name: 'Ship Karbonite', machine: 'The Maw gantry cranes', detail: 'Megablocks shipped to the Atlantis foundation and factory products; residues sealed and manifested, never dumped.', out: 'Freight out' },
  ],
  7: [ // Atlantis
    { name: 'Karbonite foundation grows', machine: 'Dock cranes + divers/ROVs', detail: 'Megablocks from Mordor are placed and locked into the floating foundation ring by ring.', out: 'Growing island' },
    { name: 'Dome + systems fit', machine: 'Island works', detail: 'Aegis dome, housing, forest soil, thrusters, gyro pods and dock fitted and sealed; water never through the canopy.', out: 'Sealed island' },
    { name: 'Pods assigned', machine: 'Registry', detail: 'Every registered user gets their own gyro pod on the rim rack; pods appear as registrations grow.', out: 'Assigned pods' },
    { name: 'Roll survival', machine: 'Gyro pods + thrusters', detail: 'On a roll call everyone musters to their pod, belts cross and buckle, dome seals, island rolls 360° with seats staying upright.', out: 'Survived roll' },
    { name: 'Launch onward', machine: 'Dock + launch freight', detail: 'Supplies and craft staged at the dock for Beyond the Gods; Atlantis is the harbour for part 8.', out: 'Orbit freight' },
  ],
  8: [ // Beyond the Gods
    { name: 'Launch from Atlantis', machine: 'Launch ring', detail: 'Craft and mining rigs freighted from Atlantis dock to orbit; Atlantis is the last harbour before the dark.', out: 'Craft in orbit' },
    { name: 'Survey targets', machine: 'Prospector craft', detail: 'Asteroids surveyed for water, metals and stronger replenishing resources before anything is mined.', out: 'Ranked targets' },
    { name: 'Mine + process', machine: 'Remote extraction rigs', detail: 'Remote rigs anchor, drill and process in place; no crews in the belt, same remote law as Mordor.', out: 'Refined resources' },
    { name: 'Return freight', machine: 'Return craft', detail: 'Mined resources returned to Atlantis and Earth, feeding stronger materials back down the chain.', out: 'Resources home' },
  ],
};

export const subprocessesFor = (index) => SUBPROCESSES[index] || [];

// Which subprocess stage is active in the labelled simulation.
export function subprocessState(index, tSeconds) {
  const stages = subprocessesFor(index);
  if (!stages.length) return null;
  const cycle = 36; // seconds per full simulated subprocess cycle
  const phase = (((tSeconds % cycle) + cycle) % cycle) / cycle;
  const stage = Math.min(stages.length - 1, Math.floor(phase * stages.length));
  return { stage, stageLabel: stages[stage].name, machine: stages[stage].machine, out: stages[stage].out, simulated: true };
}
