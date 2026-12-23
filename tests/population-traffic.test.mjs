// Population-scaled town/highway traffic + pedestrians, all
// provinces/territories (Merlin Dec 23 2026). Highways are the
// Layer 4 centrelines; traffic rides them scaled by the towns
// they serve. Modelled density, never live.
import assert from 'node:assert';
import {
  townVehicleCount, townPedestrianCount, effectivePop,
} from '../lib/provinces/population-traffic.js';

assert.ok(townVehicleCount(2700000) > townVehicleCount(100000));
assert.ok(townVehicleCount(100000) > townVehicleCount(2500));
assert.ok(townVehicleCount(2500) >= 2);
assert.ok(townPedestrianCount(2700000) > townPedestrianCount(2500));
assert.equal(effectivePop({ pop: 1234 }).estimated, false);
assert.equal(effectivePop({ pop: 0, type: 'Village' }).estimated, true);

const slugs = ['british-columbia', 'alberta', 'saskatchewan', 'manitoba',
  'ontario', 'quebec', 'new-brunswick', 'nova-scotia',
  'prince-edward-island', 'newfoundland-labrador', 'yukon',
  'northwest-territories', 'nunavut'];
for (const slug of slugs) {
  const m = await import(`../lib/${slug}/true-size.js`);
  const d = Object.values(m).find((v) => v && v.extraLayers);
  assert.ok(d, slug);
  assert.ok(d.roads && d.roads.highways.length > 0, `${slug} highways Layer 4`);
  const t = d.trafficSummary;
  assert.ok(t && t.towns === d.register.length, `${slug} every town`);
  assert.ok(t.townVehicles >= t.towns, `${slug} town vehicles`);
  assert.ok(t.pedestrians >= t.towns, `${slug} pedestrians`);
  assert.ok(t.highwayVehicles > 0, `${slug} highway traffic`);
  assert.equal(t.highways, d.roads.highways.length, `${slug} all highways`);
  const life = d.extraLayers.find((l) => l.id === 'life');
  const traffic = life.movers.filter((x) => x.kind === 'traffic');
  const peds = life.movers.filter((x) => x.kind === 'pedestrian');
  assert.equal(peds.length, t.towns, `${slug} pedestrian route per town`);
  assert.equal(
    traffic.reduce((n, x) => n + x.instances, 0),
    t.townVehicles + t.highwayVehicles, `${slug} vehicle instances`);
  assert.ok(traffic.every((x) => x.wrap === 'vehicle-body'), `${slug} vehicle wrap`);
  assert.ok(peds.every((x) => x.wrap === 'people-cloth' && x.speedKmh === 5),
    `${slug} pedestrians walk speed`);
  // Biggest town busier than smallest town.
  const townRoutes = traffic.filter((x) => x.place);
  const byPop = [...townRoutes].sort((a, b) => a.population - b.population);
  assert.ok(byPop[byPop.length - 1].instances >= byPop[0].instances,
    `${slug} population scaling`);
  assert.ok(d.infoLines.some((l) => /Population traffic/.test(l)),
    `${slug} INFO labels modelled traffic`);
  console.log(slug, t.towns, 'towns', t.townVehicles, 'town vehicles',
    t.pedestrians, 'pedestrians', t.highwayVehicles, 'highway vehicles on',
    t.highways, 'highways');
}
console.log('population-traffic PASS');
