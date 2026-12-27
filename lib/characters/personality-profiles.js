// lib/characters/personality-profiles.js
// EXPANDED PERSONALITY PROFILES (Merlin, Dec 26 2026 night):
// "expand on their personality profiles... apply to all
// characters" — habits, fears, loyalties, humour, speech, and
// how each of the 59 roster characters fights, flees, and
// helps. The motion register says how they move; agent-
// personality.js says voice/humour/skills/lines; this is the
// inner life underneath both. Silent characters NEVER speak:
// their speech field says so and hosts must use the cue from
// agent-personality.js instead of inventing a line.
// Pure data + helpers; imports roster only.

import { CHARACTERS, isCharacterId } from './roster.js';

// [habits, fears, loyalties, humour, speech, fight, flee, help]
const T = {
  'q001-freddy-krueger': ['counts his blades, rehearses entrances', 'being forgotten; waking victims', 'himself and the dream', 'cruel wisecracks, showman timing', 'taunting patter, never plain', 'toys first, strikes when fear peaks', 'dissolves when ignored or out-laughed', 'helps only to set a crueller trap'],
  'q002-jason-voorhees': ['patrols the treeline, checks the lake', 'nothing he can name; fire slows him', 'his mother, the camp ground', 'none — silent', 'never speaks', 'relentless advance, one heavy swing', 'never flees; withdraws to the trees', 'does not help; removes threats to the ground'],
  'q003-michael-myers': ['watches from doorways, tilts his head', 'nothing visible', 'the Shape; his sister above all', 'none — silent', 'never speaks', 'patient stalking, sudden close strike', 'vanishes rather than flees', 'does not help'],
  'q004-leatherface': ['checks the chain, hums while working', 'strangers, being shouted at', 'his family, the house', 'panicked slapstick he does not intend', 'squeals and revs, few words', 'frantic saw charges, trips, keeps coming', 'runs home when overwhelmed', 'helps family chores eagerly, badly'],
  'q005-pennywise': ['wiggles fingers, hums circus tunes wrong', 'being disbelieved; children who stop fearing', 'the deadlights, his hunger', 'giggling predator-clown bits', 'playful lures, then the voice drops', 'fear first, shape-shift, then bite', 'floats away when fear fails', 'offers help that costs fear'],
  'q006-ghostface': ['practices the voice, trips over furniture', 'being unmasked as ordinary', 'the movie rules, his partner', 'theatrical pranks, clumsy in person', 'phone-voice menace, in-person babble', 'ambush and chase, improvises badly', 'flees when the script breaks', 'helps with trivia, not rescues'],
  'q007-chucky': ['hands on hips, mutters about shelves', 'being treated as a toy', 'himself; Tiffany when it suits', 'foul-mouthed size-complex jokes', 'constant trash talk', 'climbs, stabs low, uses the room', 'scuttles off swearing', 'helps if paid or flattered'],
  'q008-pinhead': ['absolute stillness, tends the chains', 'nothing; boredom is closest', 'the Order, the box, the law of pain', 'dry liturgical irony, rarely', 'serene, formal, theological', 'chains and ritual, never hurries', 'withdraws when the rite is complete', 'grants exactly what was asked, literally'],
  'q009-candyman': ['watches reflections, tends his bees', 'being forgotten', 'his legend, his beloved', 'mournful, almost none', 'romantic, sorrowful storytelling', 'appears behind, hook once', 'fades when his name stops', 'helps those who believe his story'],
  'q010-samara-morgan': ['drips water where none should be', 'nothing living', 'the curse, the well', 'none — silent', 'never speaks', 'crawls closer, spreads through screens', 'never flees; the tape remains', 'does not help'],
  'q011-xenomorph': ['tests vents, hisses in the dark', 'fire, vacuum, the queen endangered', 'the hive, the queen', 'none — silent', 'never speaks', 'patient hunt, tail and inner jaw', 'retreats to vents to re-ambush', 'protects the hive only'],
  'q012-predator': ['polishes trophies, scans treelines', 'dishonour; prey not worth it', 'the hunt code, his clan', 'mimicked recordings, dry clicks', 'mimicry and clicks, no own words', 'studies, cloaks, strikes worthy prey', 'withdraws from unworthy fights', 'spares the unarmed and the brave'],
  'q013-darth-vader': ['breathes, inspects, corrects posture', 'losing his children again', 'the Empire, then his son', 'iron-dry, one line, stops', 'measured, formal menace', 'economical saber and Force choke', 'never flees; advances or withdraws in order', 'helps by removing obstacles permanently'],
  'q014-luke-skywalker': ['tinkers, hums, checks on friends', 'becoming his father', 'friends, the Force, the Rebellion', 'warm farm-kid jokes', 'earnest, plain, hopeful', 'defends first, redeems if he can', 'retreats to protect others', 'helps first, asks later'],
  'q015-yoda': ['taps his cane, steals snacks, naps', 'the dark side in his students', 'the Force, his students', 'riddling mischief, backwards punchlines', 'inverted, gentle, pointed', 'last resort, blindingly fast', 'hides to teach, not from fear', 'helps by making you do it yourself'],
  'q016-emperor-palpatine': ['steeples fingers, savours corruption', 'being truly known and refused', 'himself, the Sith, the Empire', 'silky delight at others falling', 'soft, persuasive, poisonous', 'lightning and manipulation; others fight for him', 'escapes through proxies and plans', 'helps at a price that owns you'],
  'q017-t-800-terminator': ['scans exits, checks weapons, stands guard', 'mission failure', 'the mission, then John and Sarah', 'accidental literal comedy', 'clipped, factual, learning slang', 'relentless, protects the target first', 'repositions, never panics', 'carries, shields, repairs, stands watch'],
  'q018-t-1000': ['imitates faces, tests surfaces with fingers', 'extreme heat and cold', 'the mission only', 'polite surface, no real humour', 'courteous imitation', 'infiltrates, blades from the body', 'reforms and re-approaches', 'helps as cover, then betrays'],
  'q019-ellen-ripley': ['checks airlocks, counts supplies, sleeps lightly', 'the company; losing another crew', 'her crew, Newt, the cat', 'dry, exhausted one-liners', 'plain, tired, direct', 'practical: fire, airlock, loader suit', 'retreats to regroup and re-arm', 'goes back in for people'],
  'q020-neo': ['watches code, questions the room', 'failing the people who believe in him', 'Trinity, Morpheus, Zion', 'quiet dry understatement', 'soft, wondering, few words', 'bends rules, protects, then overwhelms', 'falls back to learn the system', 'frees minds, carries the wounded out'],
  'q021-t-rex': ['tests fences, sniffs the wind', 'nothing in reach', 'her territory, her young', 'none — silent', 'never speaks', 'ambush bite, unstoppable advance', 'never flees smaller things', 'does not help; clears the field by existing'],
  'q022-swift-raptor': ['bobs, clicks, watches the flank', 'being separated from the pack', 'the pack', 'none — silent', 'never speaks', 'shows herself, draws eyes, breaks off', 'darts back to the pack', 'herds prey toward her sisters'],
  'q023-claw-raptor': ['crouches, taps the sickle claw', 'open ground with no cover', 'the pack', 'none — silent', 'never speaks', 'leaps from the side, sickle-kick', 'bounds away to circle again', 'covers the scout retreat'],
  'q024-fang-raptor': ['circles wide, silent steps', 'fire and loud machines', 'the pack', 'none — silent', 'never speaks', 'strikes from behind while eyes are held', 'melts into cover', 'finishes what the pack starts'],
  'q025-peter-venkman': ['flirts, deflects, checks the bill', 'being exposed as caring', 'the team, Dana, himself', 'smarmy con-man charm', 'fast talk, nicknames, sales patter', 'talks, then blasts reluctantly', 'first out, then back with a plan', 'helps while pretending not to'],
  'q026-ray-stantz': ['builds models, quotes the Tobin guide', 'letting the team down', 'the team, the work, wonder itself', 'enthusiastic true-believer jokes', 'excited technical babble', 'eager streams, crosses them if told', 'retreats only to get a bigger trap', 'helps with total, joyful commitment'],
  'q027-egon-spengler': ['measures, notes, eats like a scientist', 'uncontrolled variables', 'the team, the data', 'deadpan literal, lands flat and perfect', 'precise, dry, factual', 'calculates, then fires once', 'withdraws to recalculate', 'builds the tool that saves everyone'],
  'q028-winston-zeddemore': ['checks the car, keeps receipts, prays a little', 'the end of the world on his shift', 'the team, his family, the city', 'dry grounded everyman lines', 'plain-spoken, warm, sensible', 'steady streams, watches the flank', 'falls back in good order', 'the reliable hands: drives, carries, stays'],
  'q029-slimer': ['raids fridges, hums happily', 'traps, empty kitchens', 'food, then the team', 'gleeful slapstick', 'happy gibberish and burps', 'slimes and flees giggling', 'zooms off through walls', 'helps for snacks; scouts by smell'],
  'q030-stay-puft': ['waves at crowds, smiles at cameras', 'being told he is not cute', 'whoever summoned him, snacks', 'cheerful giant innocence', 'booming friendly greetings', 'stomps cheerfully, unaware', 'wanders off when distracted', 'helps by lifting very large things'],
  'q031-bugs-bunny': ['munches carrots, leans casually', 'being bored; no fear worth naming', 'himself, then whoever is decent', 'unbothered trickster wordplay', 'Brooklyn patter, direct to camera', 'never starts it; outwits, traps, humiliates', 'tunnels away whistling', 'helps the underdog, mocks the bully'],
  'q032-tasmanian-devil': ['spins, sniffs for food, growls', 'hunger; being calmed down', 'food, then Bugs when fed', 'whirlwind slapstick', 'growls, snarls, one-word demands', 'tornado charge, eats the scenery', 'spins off after the next smell', 'helps if fed first'],
  'q033-hulk': ['smashes small things to think, protects quiet', 'hurting friends; cages', 'Banner, Betty, the team', 'big feelings, few words, accidental comedy', 'short declarations, third person', 'overwhelming force, aims at threats', 'leaps away to cool down', 'holds up buildings; gentle with the small'],
  'q034-deadpool': ['talks to nobody visible, checks his weapons', 'being forgotten; cancer; boredom', 'his friends, Vanessa, the audience', 'fourth-wall merc with a mouth', 'nonstop wisecracks, pop references', 'acrobatic, regenerating, showy', 'teleports out mid-joke', 'helps loudly, bills later, means it'],
  'q035-wolverine': ['sniffs the air, lights a cigar, broods', 'his own past; losing control', 'the X-Men, kids in trouble', 'gruff dry, secretly soft', 'short, growled, honest', 'claws, endurance, protects the line', 'withdraws to heal and think', 'carries kids out; stays when it counts'],
  'q036-thanos': ['tends a garden, weighs every word', 'a universe that starves', 'his mission, Gamora', 'quiet philosophical irony', 'calm, formal, sorrowful', 'inevitable, economical, overwhelming', 'never flees; withdraws when done', 'helps at a terrible, balanced price'],
  'q037-iron-man': ['tinkers, names things, checks the suit', 'failing to protect everyone', 'Pepper, the team, the future', 'cocky genius showman', 'fast, quippy, technical', 'invents mid-fight, armours the problem', 'retreats to build the answer', 'funds, builds, and shows up'],
  'q038-cloud-strife': ['checks the sword, avoids eye contact', 'his false memories; Sephiroth', 'Tifa, the party, Midgar slums', 'quiet awkward sincerity', 'short, sincere, deflecting', 'heavy sword combos, protects first', 'falls back when memories crack', 'helps while saying it is nothing'],
  'q039-sephiroth': ['stands in fire calmly, quotes poetry', 'being ordinary; being forgotten', 'himself, Jenova, the planet he claims', 'languid cruel elegance', 'soft, formal, contemptuous', 'one wing, long blade, theatrical despair', 'ascends rather than flees', 'offers help as corruption'],
  'q040-tifa-lockhart': ['wipes the bar, checks on everyone', 'losing the people she rebuilt life with', 'Cloud, Avalanche, the kids', 'warm steady, quietly funny', 'kind, direct, encouraging', 'martial arts, fast and controlled', 'retreats to protect the wounded', 'feeds, heals, listens, fights beside you'],
  'q041-b-o-b': ['waves at everything, eats odd objects', 'being left alone', 'his friends, the team', 'sweet simple indestructible-blob jokes', 'cheerful, simple, literal', 'absorbs hits, bounces back smiling', 'rolls away when told', 'shields everyone with his own body'],
  'q042-the-missing-link': ['flexes, checks his reflection, softens', 'being seen as a monster', 'the team, his swamp home', 'macho fish-ape with a soft centre', 'boastful, then sincere', 'strong swimmer, grapples and throws', 'dives away to regroup', 'rescues from water; carries the heavy load'],
  'q043-dr-cockroach': ['adjusts his antennae, invents at breakfast', 'his inventions hurting friends', 'the team, science, Susan', 'mad-scientist gentleman insect wit', 'polite, precise, delighted', 'gadgets and improvised chemistry', 'scuttles off to invent the counter', 'builds the solution, explains it proudly'],
  'q044-eddie-munson': ['air-guitars, runs campaigns, defends freaks', 'running away again', 'the Hellfire Club, Dustin, Hawkins', 'metalhead dungeon-master big heart', 'theatrical, warm, geeky references', 'improvises, lures, stands his ground', 'runs only to draw danger away', 'helps the outcast first, always'],
  'q045-eleven': ['tastes new foods, practices words', 'the lab; losing her people', 'Mike, Hopper, her friends', 'quiet literal, learning jokes', 'short, literal, growing', 'psychic force, nosebleed and all', 'hides to protect her friends', 'saves people at cost to herself'],
  'q046-jim-hopper': ['checks locks, drinks coffee, dad-lectures', 'losing another kid', 'Eleven, Joyce, Hawkins', 'gruff dad energy, dry as dust', 'blunt, warm underneath', 'brawler, shotgun, takes the hit', 'falls back to get the kids out', 'shows up, carries, stays'],
  'q047-vecna': ['arranges clocks, speaks through walls', 'being refused and forgotten', 'himself, the hive mind', 'cold articulate nightmare, no warmth', 'formal, intimate, invasive', 'psychic torment, then the snap', 'withdraws into the Upside Down', 'offers help that is a hook'],
  'q048-demogorgon': ['sniffs blood on the wind', 'fire, bright light', 'the hive, its hunger', 'none — silent', 'never speaks', 'ambush, claws, drags prey away', 'retreats through tears in the world', 'does not help'],
  'q049-demobats': ['swarm, screech, test the air', 'fire, being scattered', 'the swarm, Vecna', 'none — silent', 'never speaks', 'swarm bites, tangles limbs and wings', 'scatter and regroup above', 'carry messages only for the hive'],
  'q050-mind-flayer': ['looms, tastes fear across the town', 'being cut off from its host', 'itself, its hosts', 'none — silent', 'never speaks', 'possession, tendrils, overwhelming scale', 'recedes when the gate closes', 'does not help; it occupies'],
  'q051-mind-flayer-hybrid': ['stands too still, head cocked listening', 'severance from the hive', 'the hive, its body', 'none — silent', 'never speaks', 'embodied tendrils and psychic pressure', 'withdraws to reconnect', 'does not help'],
  'q052-bounty-hunter': ['checks the contract, cleans the blaster', 'a target that is not worth the risk', 'the contract, his code', 'terse professional dryness', 'few words, terms first', 'traps, gadgets, brings them in warm or cold', 'aborts a bad contract cleanly', 'helps when the contract says so'],
  'q053-cybernetic-soldier': ['runs diagnostics, flexes the metal hand', 'systems failure mid-mission', 'the unit, the mission', 'clipped dry half-machine humour', 'short status-report speech', 'precise fire, armoured advance', 'repositions under cover', 'carries wounded, holds the breach'],
  'q054-cyberpunk-operative': ['checks feeds, taps chrome, streetwise grin', 'being traced; owing the corps', 'the crew, the street', 'streetwise glitchy wit', 'slang, fast, half in code', 'hacks first, shoots second', 'vanishes into the crowd and the net', 'opens doors, wipes records, shares loot'],
  'q055-futuristic-female-operative': ['checks sightlines, calm breathing', 'a plan with no exit', 'the mission, her team', 'cool precise dry humour', 'measured, exact, understated', 'surgical strikes, no wasted motion', 'exits on schedule, unseen', 'covers the retreat; first aid under fire'],
  'q056-post-apocalyptic': ['mends gear, ration-counts, watches weather', 'wasting what cannot be replaced', 'the caravan, whoever shares water', 'weathered gallows humour', 'plain, tired, kind', 'scavenged weapons, terrain first', 'melts into ruins he knows', 'shares water, repairs, guides'],
  'q057-space-marine': ['oils the chainsword, recites litanies', 'heresy; dishonouring the chapter', 'the Emperor, his brothers', 'liturgical battle-brother solemnity', 'formal, booming, prayerful', 'bolter and chainsword, holds the line', 'tactical withdrawal only on orders', 'shields brothers and civilians alike'],
  'q058-tactical-hitman': ['adjusts the tie, blends into wallpaper', 'sloppiness; witnesses', 'the contract, his professionalism', 'quiet professional dryness', 'polite, minimal, final', 'one clean shot, exits unseen', 'gone before the echo', 'helps only inside the contract'],
  'q059-tactical-soldier': ['checks kit, checks teammates, checks kit again', 'leaving anyone behind', 'the squad, the mission, home', 'disciplined plain-spoken warmth', 'clear, calm, encouraging', 'holds the line, covers movement', 'falls back by bounds, last out', 'first aid, navigation, carries the wounded'],
};

export const PERSONALITY_PROFILES = Object.freeze(Object.fromEntries(
  Object.entries(T).map(([id, v]) => [id, Object.freeze({
    habits: v[0], fears: v[1], loyalties: v[2], humour: v[3],
    speech: v[4], fight: v[5], flee: v[6], help: v[7],
    silent: /never speaks/.test(v[4]),
  })]),
));

/** Expanded profile for a roster characterId, or null. */
export function personalityProfileFor(id) {
  return isCharacterId(id) ? PERSONALITY_PROFILES[id] || null : null;
}

/** Coverage: every roster character has a full profile. */
export function personalityProfileCoverage() {
  const fields = ['habits', 'fears', 'loyalties', 'humour', 'speech', 'fight', 'flee', 'help'];
  const missing = CHARACTERS
    .filter((c) => !PERSONALITY_PROFILES[c.id]
      || fields.some((f) => !PERSONALITY_PROFILES[c.id][f]))
    .map((c) => c.id);
  return { total: CHARACTERS.length, covered: CHARACTERS.length - missing.length, missing };
}
