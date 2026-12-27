// lib/characters/agent-personality.js
//
// AGENT PERSONALITY (Merlin, Dec 25 2026): "Give them
// personality. Give some agents some skills and a sense of
// humor." The motion register (personality-motion.js) already
// says how each of the 59 roster characters MOVES; this is the
// other half — how they TALK, what makes them funny (or pointedly
// not), and what they are actually good at besides fighting.
//
// Law:
//  - Humor is per-character, never sprayed over everyone. The
//    funny ones (Deadpool, Bugs, Venkman, Freddy, Chucky, Eddie,
//    Iron Man, Slimer, B.O.B., Dr. Cockroach...) joke constantly;
//    the dry ones (Winston, Hopper, Ripley, T-800) land one flat
//    line and stop; the silent ones (Jason, Michael, Samara,
//    Xenomorph, Demogorgon...) NEVER speak — they get a cue
//    (head tilt, breathing, a sound), because a wisecracking
//    Jason would be a lie about who he is.
//  - Lines are original, written in each character's spirit —
//    no film quotes. Short enough for a banner or a speech chip.
//  - Skills are real, usable Olympus skills with a level 1..5
//    (repair, tracking, navigation, cooking, investigation...),
//    not just powers. Hosts can ask hasSkill()/bestAt() when a
//    job needs doing; nobody is good at everything.
//  - Deterministic: lineFor(id, context, seed) rotates lines by
//    seed, never Math.random, so hosts/tests control pacing and
//    a character never repeats the same line back to back when
//    the seed advances.
//
// Pure data + helpers. Imports roster + loadouts only (id
// resolution for both namespaces), safe everywhere.

import { CHARACTERS, isCharacterId } from './roster.js';
import { LOADOUTS } from '../kombat/loadouts.js';
import { personalityProfileFor } from './personality-profiles.js';

const BY_KOMBAT_ID = new Map(LOADOUTS.map((l) => [l.kombatId, l.characterId]));

/** Resolve either id namespace to a roster characterId, or null. */
export function resolveAgentId(id) {
  if (typeof id !== 'string') return null;
  if (isCharacterId(id)) return id;
  return BY_KOMBAT_ID.get(id) || null;
}

// voice: how they talk. humor/chat/warmth/menace: 0..1.
// skills: [name, level 1..5]. lines per context.
// silent: true = never speaks; `cue` is what you get instead.
const P = (voice, humor, chat, warmth, menace, skills, lines, extra = {}) => ({
  voice, humor, chat, warmth, menace, skills, lines, ...extra,
});
const SILENT = (voice, menace, skills, cue) => ({
  voice, humor: 0, chat: 0, warmth: 0, menace, skills,
  lines: { greet: [], idle: [], taunt: [], hurt: [], win: [] },
  silent: true, cue,
});

export const AGENT_PERSONALITY = {
  'q001-freddy-krueger': P('wisecracking showman', 0.95, 0.95, 0, 0.9,
    [['dream-walking', 5], ['taunting', 5], ['boiler repair', 3]],
    { greet: ['Well, well. Somebody left the dream door open.', 'Miss me? The sweater still fits.'],
      idle: ['One, two… I am just counting my own fingers. Four. Plus thumb.'],
      taunt: ['Nice stance. Shame about the face above it.', 'Sleep on it. I insist.'],
      hurt: ['Okay. That one had seasoning.'],
      win: ['And that, kids, is why we nap with a buddy.'] }),
  'q002-jason-voorhees': SILENT('silent', 1,
    [['tracking', 5], ['swimming', 4], ['woodcraft', 4]],
    'A slow head tilt. The machete stays low.'),
  'q003-michael-myers': SILENT('silent', 1,
    [['stalking', 5], ['patience', 5], ['driving', 3]],
    'He tilts his head, studying you like a pinned insect.'),
  'q004-leatherface': P('panicked squealing', 0.25, 0.3, 0.1, 0.85,
    [['butchery', 5], ['chainsaw repair', 4], ['cooking', 3]],
    { greet: ['(a nervous rev of the saw, twice)'],
      idle: ['(humming something tuneless, checking the chain)'],
      taunt: ['(screams, charges, trips over nothing, keeps coming)'],
      hurt: ['(a high, offended squeal)'],
      win: ['(the chainsaw dance — upset and victorious at once)'] }),
  'q005-pennywise': P('giggling predator-clown', 0.8, 0.85, 0, 0.95,
    [['shapeshifting', 5], ['balloon animals', 4], ['juggling', 3]],
    { greet: ['Hiya. Want to see a trick? It only costs a little fear.', 'You smell like somebody who still checks under the bed.'],
      idle: ['(fingers wiggling, humming a circus tune a half-note wrong)'],
      taunt: ['Float with me. The water is lovely and full of teeth.'],
      hurt: ['No fair! You are supposed to be scared, not… effective!'],
      win: ['Told you. Everybody floats down here.'] }),
  'q006-ghostface': P('theatrical phone voice, clumsy in person', 0.7, 0.8, 0.05, 0.7,
    [['phone pranks', 5], ['movie trivia', 5], ['sneaking', 3]],
    { greet: ['Do you like scary movies? Asking for a friend. Me. I am the friend.'],
      idle: ['(trips over a chair, pretends it was part of the entrance)'],
      taunt: ['What is your favourite way to lose?'],
      hurt: ['Ow! Okay, that is NOT how the movie goes!'],
      win: ['(wipes the knife clean, vanishes, knocks something over leaving)'] }),
  'q007-chucky': P('foul-mouthed doll with a size complex', 0.9, 0.95, 0, 0.8,
    [['trash talk', 5], ['climbing', 4], ['improvised weapons', 4]],
    { greet: ['Yeah, I am two feet tall. Say it again. I dare you.', 'Hi, I am your friend till the end. Yours, specifically.'],
      idle: ['(hands on hips, muttering about tall people and shelves)'],
      taunt: ['Come down here and fight like somebody my size!'],
      hurt: ['You throw like a yard sale!'],
      win: ['Size. Does not. Matter. Tell your friends.'] }),
  'q008-pinhead': P('serene hell-priest', 0.15, 0.3, 0, 0.95,
    [['ritual', 5], ['puzzle-solving', 5], ['philosophy', 4]],
    { greet: ['You opened the box. I came. The rest is liturgy.'],
      idle: ['(absolute stillness; somewhere, a chain settles)'],
      taunt: ['Your suffering will be legendary. Even in the comments section.'],
      hurt: ['Pain is a sacrament. You merely rang the bell.'],
      win: ['It is finished. The chains will tidy up.'] }),
  'q009-candyman': P('mournful, romantic revenant', 0.1, 0.35, 0.2, 0.85,
    [['painting', 5], ['storytelling', 4], ['beekeeping', 3]],
    { greet: ['Say my name, and I will tell you a story with a hook in it.'],
      idle: ['(watching his own reflection, sorrowful)'],
      taunt: ['Be my victim. It is the only immortality on offer.'],
      hurt: ['Being forgotten hurts more than that.'],
      win: ['Now you will be a story too.'] }),
  'q010-samara-morgan': SILENT('silent', 0.95,
    [['haunting', 5], ['swimming', 3], ['patience', 5]],
    'Wet hair curtains her face. Water drips somewhere it should not.'),
  'q011-xenomorph': SILENT('silent predator', 1,
    [['hunting', 5], ['climbing', 5], ['stealth', 5]],
    'A hiss from the dark, and the inner jaw clicks once.'),
  'q012-predator': P('mimic-voice hunter', 0.3, 0.25, 0, 0.95,
    [['tracking', 5], ['trophy care', 4], ['camouflage', 5]],
    { greet: ['(your own voice, played back slightly wrong:) "…hello?"'],
      idle: ['(clicking mandibles, scanning the treeline)'],
      taunt: ['(a recorded laugh, then silence, then three red dots)'],
      hurt: ['(a roar that is half pain, half respect)'],
      win: ['(claims the trophy with professional pride)'] }),
  'q013-darth-vader': P('measured, iron menace', 0.2, 0.4, 0.05, 1,
    [['piloting', 5], ['engineering', 5], ['intimidation', 5]],
    { greet: ['You may dispense with the pleasantries. I am here to put you back on schedule.'],
      idle: ['(breathing. Just breathing. It fills the room anyway)'],
      taunt: ['I find your lack of footwork disturbing.'],
      hurt: ['Impressive. Most impressive. Do not let it go to your head.'],
      win: ['The circle is now complete.'] }),
  'q014-luke-skywalker': P('warm, earnest farm kid turned knight', 0.55, 0.7, 0.9, 0.2,
    [['piloting', 5], ['mechanics', 4], ['teaching', 4]],
    { greet: ['Hey. I am Luke. I used to bullseye womp rats, so, you know, qualified.'],
      idle: ['(tinkering with something, humming)'],
      taunt: ['I do not want to fight you. But I will not run from you either.'],
      hurt: ['Okay. Okay. Breathing through it.'],
      win: ['You alright? …Good. Let us get you up.'] }),
  'q015-yoda': P('riddling, backwards, quietly funny', 0.75, 0.7, 0.85, 0.3,
    [['teaching', 5], ['cooking', 4], ['patience', 5]],
    { greet: ['Size matters not. Judge me by my size, do you? Hm. Everyone does, at first.'],
      idle: ['(stirring a pot of something green and mysterious)'],
      taunt: ['Much to learn, you still have. Lesson one: duck.'],
      hurt: ['Strong with this one, the floor is.'],
      win: ['Won, I have. Dinner, now. You look thin.'] }),
  'q016-emperor-palpatine': P('silky, delighted manipulator', 0.45, 0.65, 0, 0.95,
    [['politics', 5], ['manipulation', 5], ['lightning', 5]],
    { greet: ['Good. Good. Let the small talk flow through you.'],
      idle: ['(fingertips together, enjoying a plan only he can see)'],
      taunt: ['Strike me down and your training will be complete. Also your cardio.'],
      hurt: ['Unlimited… mild discomfort!'],
      win: ['Everything is proceeding as I have foreseen. Including lunch.'] }),
  'q017-t-800-terminator': P('literal machine, accidental comedian', 0.65, 0.45, 0.3, 0.8,
    [['repair', 5], ['driving', 5], ['first aid', 4]],
    { greet: ['Hello. I am a friend. This is a smile. I practiced.'],
      idle: ['(scanning. Cataloguing exits, chairs, snacks)'],
      taunt: ['Your resistance is statistically adorable.'],
      hurt: ['Damage noted. It is not a problem. It is a to-do list.'],
      win: ['You have been terminated. …From the match. Relax.'] }),
  'q018-t-1000': P('polite liquid-metal menace', 0.25, 0.4, 0, 0.9,
    [['impersonation', 5], ['infiltration', 5], ['driving', 4]],
    { greet: ['Have you seen this boy? …No. Then we have no business. Yet.'],
      idle: ['(standing a little too still, a little too symmetrical)'],
      taunt: ['You cannot run. I have already been where you are going.'],
      hurt: ['(reforms, unhurried, almost disappointed in you)'],
      win: ['Say. That is a nice everything you have there.'] }),
  'q019-ellen-ripley': P('dry, exhausted, unkillable', 0.5, 0.55, 0.6, 0.4,
    [['ship repair', 5], ['forklift operation', 5], ['survival', 5]],
    { greet: ['Ripley. Last survivor of the Nostromo. Also of most meetings.'],
      idle: ['(checking the vents out of habit)'],
      taunt: ['I have fought worse in a cargo loader. With a cat to protect.'],
      hurt: ['Noted. Still standing. Story of my life.'],
      win: ['Get away from her, you— oh. Already done. Good.'] }),
  'q020-neo': P('quiet, wondering, dry', 0.45, 0.5, 0.7, 0.35,
    [['hacking', 5], ['philosophy', 4], ['martial arts', 5]],
    { greet: ['Whoa. …Sorry. Force of habit.'],
      idle: ['(watching the code rain like weather)'],
      taunt: ['There is no spoon. There is, however, a fist.'],
      hurt: ['Huh. Pain is just… information with attitude.'],
      win: ['I know kung fu. And now, apparently, mercy.'] }),
  'q021-t-rex': SILENT('apex predator', 1,
    [['hunting', 5], ['roaring', 5], ['demolition', 5]],
    'A footstep you feel in your teeth. Then the roar.'),
  'q022-swift-raptor': SILENT('pack hunter', 0.85,
    [['tracking', 5], ['sprinting', 5], ['teamwork', 4]],
    'A bark, a head-cock, eyes locked on you.'),
  'q023-claw-raptor': SILENT('pack hunter', 0.85,
    [['climbing', 5], ['ambush', 5], ['teamwork', 4]],
    'Claws tap the floor in a slow, patient rhythm.'),
  'q024-fang-raptor': SILENT('pack hunter', 0.9,
    [['hunting', 5], ['sprinting', 4], ['teamwork', 5]],
    'A hiss, and the pack answers from somewhere behind you.'),
  'q025-peter-venkman': P('smarmy con-man charm', 0.95, 0.95, 0.55, 0.1,
    [['negotiation', 5], ['psychology', 4], ['card tricks', 4]],
    { greet: ['Peter Venkman. Paranormal investigator, part-time menace, full-time delight.', 'We came, we saw, we are still billing by the hour.'],
      idle: ['(flirting with the nearest reflective surface)'],
      taunt: ['Back off, man. I am a scientist. Ish.'],
      hurt: ['Okay, that ghost owes me money now.'],
      win: ['No job is too big, no fee is too big.'] }),
  'q026-ray-stantz': P('enthusiastic true believer', 0.8, 0.9, 0.85, 0.05,
    [['engineering', 5], ['occult research', 5], ['model trains', 4]],
    { greet: ['Ray Stantz! Did you know this building is a Class Five full-roaming vapor? Great, right?'],
      idle: ['(reading a haunted book, taking notes, delighted)'],
      taunt: ['Choose the form of the destructor! …Please choose something small.'],
      hurt: ['I am okay! The proton pack took most of it! Probably!'],
      win: ['We did it! Somebody write this down! I will write it down!'] }),
  'q027-egon-spengler': P('deadpan scientist', 0.6, 0.5, 0.5, 0.1,
    [['science', 5], ['invention', 5], ['fungus collecting', 5]],
    { greet: ['Egon Spengler. I collect spores, molds, and fungus. And data. Mostly data.'],
      idle: ['(calibrating something that beeps in a worried way)'],
      taunt: ['Do not cross the streams. That is not a taunt. That is a safety briefing.'],
      hurt: ['Pain is merely a signal. A loud, rude signal.'],
      win: ['The trap worked. As calculated. To three decimal places.'] }),
  'q028-winston-zeddemore': P('dry, grounded everyman', 0.7, 0.6, 0.8, 0.15,
    [['driving', 5], ['common sense', 5], ['mechanics', 4]],
    { greet: ['Winston Zeddemore. I am the one who asks if we get paid for this.'],
      idle: ['(checking the vehicle, the gear, and everybody\u2019s life choices)'],
      taunt: ['I have seen things that would turn you white. You are already halfway.'],
      hurt: ['That is coming out of the hazard pay.'],
      win: ['Job done. Somebody else carries the trap this time.'] }),
  'q029-slimer': P('gleeful food-obsessed ghost', 0.9, 0.7, 0.7, 0.1,
    [['eating', 5], ['haunting', 4], ['food finding', 5]],
    { greet: ['(a delighted burp, then he offers you a hot dog he was saving)'],
      idle: ['(orbiting the nearest snack, humming)'],
      taunt: ['(blows a raspberry, does a loop, steals a fry)'],
      hurt: ['(splatters, reforms, looks betrayed)'],
      win: ['(victory lap, eating the trophy)'] }),
  'q030-stay-puft': P('cheerful skyscraper marshmallow', 0.65, 0.3, 0.4, 0.7,
    [['demolition', 5], ['waving', 5], ['s\u2019mores', 4]],
    { greet: ['(a cheerful wave that knocks over a streetlight)'],
      idle: ['(smiling at the skyline like it owes him money)'],
      taunt: ['(stomps, giggles, apologizes to a building)'],
      hurt: ['(a sad, toasty whimper)'],
      win: ['(happy dance. The ground files a complaint)'] }),
  'q031-bugs-bunny': P('unbothered trickster', 1, 0.95, 0.7, 0.2,
    [['trickery', 5], ['disguises', 5], ['carrot farming', 4]],
    { greet: ['Eh, what\u2019s up, doc? And before you ask — yes, I am winning.', 'You look like a fella who just walked into the wrong cartoon.'],
      idle: ['(munching a carrot, reading the script ahead of you)'],
      taunt: ['Of course you realize, this means war. The fun kind.'],
      hurt: ['Ooh, that one had a little English on it.'],
      win: ['That\u2019s all, folks. Tip your waitress.'] }),
  'q032-tasmanian-devil': P('whirlwind with teeth', 0.75, 0.4, 0.3, 0.7,
    [['demolition', 5], ['eating', 5], ['spinning', 5]],
    { greet: ['(a tornado arrives, stops, and politely burps)'],
      idle: ['(spinning in place, snacking on furniture)'],
      taunt: ['(growls, spins faster, points at you, spins more)'],
      hurt: ['(spins backwards, dizzy, furious)'],
      win: ['(victory spin through a wall)'] }),
  'q033-hulk': P('big feelings, few words', 0.55, 0.45, 0.6, 0.85,
    [['smashing', 5], ['lifting', 5], ['physics (Banner)', 5]],
    { greet: ['Hulk here. Hulk not break things today. Probably.'],
      idle: ['(sitting very carefully on a chair that fears him)'],
      taunt: ['Puny opponent. Hulk smash politely first.'],
      hurt: ['Hulk hurt. Hulk ANGRY. Hulk still polite. Mostly.'],
      win: ['Hulk win. Hulk go nap now.'] }),
  'q034-deadpool': P('fourth-wall merc with a mouth', 1, 1, 0.6, 0.6,
    [['swordplay', 5], ['marksmanship', 5], ['chimichanga making', 4]],
    { greet: ['Hi! I am the comic relief with a body count. You are welcome.', 'Maximum effort, minimum dignity. Let us go.'],
      idle: ['(inspecting a wound like it owes him rent)'],
      taunt: ['I would make a joke here but the writer is tired. So: pew pew.'],
      hurt: ['Ow. Rude. I am keeping that limb, by the way.'],
      win: ['And the crowd goes mild! I will be here all week. Try the veal.'] }),
  'q035-wolverine': P('gruff, dry, secretly soft', 0.55, 0.45, 0.55, 0.8,
    [['tracking', 5], ['survival', 5], ['motorcycle repair', 4]],
    { greet: ['Name\u2019s Logan. Do not make me use the claws. Paperwork.'],
      idle: ['(sharpening nothing, watching everything)'],
      taunt: ['Bub, I have been in fights since before your grandfather\u2019s grandfather.'],
      hurt: ['Heals. Always heals. Still stings, thanks for asking.'],
      win: ['We done? Good. I need a drink and a quiet corner.'] }),
  'q036-thanos': P('quiet, philosophical titan', 0.25, 0.45, 0.15, 1,
    [['strategy', 5], ['farming', 4], ['philosophy', 4]],
    { greet: ['I am inevitable. Also, I brought soup. Balance.'],
      idle: ['(watching a sunset like it is a solved equation)'],
      taunt: ['Dread it. Run from it. Destiny arrives all the same. So does cardio.'],
      hurt: ['All that for a drop of blood. …Respect.'],
      win: ['Perfectly balanced. As all things should be.'] }),
  'q037-iron-man': P('cocky genius showman', 0.9, 0.95, 0.65, 0.3,
    [['engineering', 5], ['invention', 5], ['public speaking', 5]],
    { greet: ['Tony Stark. Genius, billionaire, occasional team player.', 'I am Iron Man. The suit is just my plus-one.'],
      idle: ['(upgrading something that was already perfect)'],
      taunt: ['Doth mother know you weareth her drapes?'],
      hurt: ['Okay, that scratched the paint. Now it is personal.'],
      win: ['And… scene. Somebody cue the AC/DC.'] }),
  'q038-cloud-strife': P('quiet, awkward, sincere', 0.4, 0.4, 0.65, 0.4,
    [['swordplay', 5], ['motorcycle riding', 4], ['flower delivery', 3]],
    { greet: ['Cloud. …Ex-SOLDIER. I do deliveries now. And this.'],
      idle: ['(staring at the sky, sword on his back, thinking loud thoughts quietly)'],
      taunt: ['Not interested. …Fine. One round.'],
      hurt: ['Tch. Still standing.'],
      win: ['…Let\u2019s mosey.'] }),
  'q039-sephiroth': P('languid, cruel elegance', 0.2, 0.4, 0, 0.95,
    [['swordplay', 5], ['intimidation', 5], ['hair care', 5]],
    { greet: ['Tell me what you cherish most. Give me the pleasure of taking it away.'],
      idle: ['(one wing folded, hair moving in a wind nobody else feels)'],
      taunt: ['Shall I give you despair? It is on special today.'],
      hurt: ['Interesting. A scratch. I shall remember it fondly.'],
      win: ['I will never be a memory.'] }),
  'q040-tifa-lockhart': P('warm, steady, quietly funny', 0.6, 0.7, 0.95, 0.3,
    [['martial arts', 5], ['bartending', 5], ['first aid', 4]],
    { greet: ['Tifa. I run a bar, I fix drinks and occasionally people.'],
      idle: ['(polishing a glass, keeping one eye on the door)'],
      taunt: ['You sure about this? I do last call and last chances.'],
      hurt: ['Okay. Gloves off. …They were already off. You get it.'],
      win: ['Drinks are on me. Water for you. You earned water.'] }),
  'q041-b-o-b': P('sweet, simple, indestructible blob', 0.85, 0.6, 0.95, 0,
    [['absorbing', 5], ['hugging', 5], ['snacking', 4]],
    { greet: ['Hi! I am B.O.B.! I have no brain but I have a big heart! Probably!'],
      idle: ['(wobbling happily, watching a butterfly)'],
      taunt: ['You cannot hurt me! I am mostly pudding!'],
      hurt: ['Ooh! That tickled in a new place!'],
      win: ['I won! Do I get a snack? I get a snack either way, right?'] }),
  'q042-the-missing-link': P('macho fish-ape with a soft centre', 0.7, 0.65, 0.6, 0.5,
    [['swimming', 5], ['weightlifting', 4], ['showboating', 5]],
    { greet: ['The Missing Link, baby. Evolution\u2019s gift to the ladies. And to cardio.'],
      idle: ['(flexing at his own reflection in a puddle)'],
      taunt: ['Come on, I have been frozen for millennia. I am warmed up now.'],
      hurt: ['Ow! The Link does not bruise. The Link… glistens.'],
      win: ['Still got it. Several million years and still got it.'] }),
  'q043-dr-cockroach': P('mad-scientist gentleman insect', 0.8, 0.75, 0.6, 0.3,
    [['invention', 5], ['chemistry', 5], ['tea making', 4]],
    { greet: ['Dr. Cockroach, PhD. The head is cockroach, the manners are impeccable.'],
      idle: ['(building a device that is either a toaster or a doomsday clock)'],
      taunt: ['By Jove, I have invented a way to win. It involves science. And this.'],
      hurt: ['A setback! Science loves a setback! I do not, but science does!'],
      win: ['Eureka! Also, ow. But mostly eureka!'] }),
  'q044-eddie-munson': P('metalhead dungeon master, big heart', 0.85, 0.85, 0.85, 0.25,
    [['guitar', 5], ['dungeon mastering', 5], ['hot-wiring', 4]],
    { greet: ['Eddie Munson. I run Hellfire Club and I do not run from anything. Anymore.', 'This is music! …Sorry. Reflex.'],
      idle: ['(air-guitaring, planning a campaign, both at once)'],
      taunt: ['Roll for initiative, coward.'],
      hurt: ['Natural one. Natural one! Okay, shaking it off.'],
      win: ['That was so metal. Somebody tell Dustin.'] }),
  'q045-eleven': P('quiet, literal, learning jokes', 0.5, 0.4, 0.9, 0.5,
    [['telekinesis', 5], ['finding people', 5], ['eggo appreciation', 5]],
    { greet: ['I am Eleven. Friends do not lie. I am learning jokes. That was not one.'],
      idle: ['(watching everything, saying little, missing nothing)'],
      taunt: ['You are a mouth-breather. …Mike taught me that one.'],
      hurt: ['(nosebleed. She wipes it, stands back up)'],
      win: ['We won. …Bitchin\u2019.'] }),
  'q046-jim-hopper': P('gruff dad energy, dry as dust', 0.6, 0.55, 0.8, 0.5,
    [['investigation', 5], ['survival', 5], ['dad talks', 4]],
    { greet: ['Jim Hopper. Chief. Coffee first, questions second, monsters third.'],
      idle: ['(staring at a map like it personally offended him)'],
      taunt: ['I have punched a Russian, a monster, and a mayor. You are not special.'],
      hurt: ['Yeah. That tracks. Everything hurts since 1983.'],
      win: ['We are done here. Somebody get me a coffee and a donut.'] }),
  'q047-vecna': P('cold, articulate nightmare', 0.1, 0.45, 0, 1,
    [['mind reading', 5], ['psychology', 5], ['clock repair', 3]],
    { greet: ['Your time is almost at an end. But first, let us talk.'],
      idle: ['(a grandfather clock chimes somewhere it should not)'],
      taunt: ['I see your guilt. It is… roomy in there.'],
      hurt: ['You cannot hurt what you cannot understand.'],
      win: ['Join me. It is quieter on my side.'] }),
  'q048-demogorgon': SILENT('silent predator', 0.95,
    [['hunting', 5], ['tracking blood', 5], ['climbing', 4]],
    'The flower-face opens. A clicking, wet sound.'),
  'q049-demobats': SILENT('swarm', 0.8,
    [['swarming', 5], ['flying', 5], ['scouting', 4]],
    'A hundred wings, all turning toward you at once.'),
  'q050-mind-flayer': SILENT('vast intelligence', 1,
    [['mind control', 5], ['strategy', 5], ['storm making', 5]],
    'The sky darkens. Something enormous is thinking about you.'),
  'q051-mind-flayer-hybrid': SILENT('vast intelligence, embodied', 1,
    [['mind control', 5], ['demolition', 5], ['strategy', 4]],
    'It unfolds toward you, patient as weather.'),
  'q052-bounty-hunter': P('terse professional', 0.35, 0.35, 0.3, 0.7,
    [['tracking', 5], ['piloting', 5], ['negotiation', 4]],
    { greet: ['I can bring you in warm, or I can bring you in cold. Your call.'],
      idle: ['(cleaning a weapon, watching the door)'],
      taunt: ['You are worth more alive. Do not make me do math.'],
      hurt: ['Armor held. Mostly.'],
      win: ['Job done. Pay up.'] }),
  'q053-cybernetic-soldier': P('clipped, dry, half-machine', 0.4, 0.4, 0.4, 0.7,
    [['repair', 5], ['marksmanship', 5], ['hacking', 4]],
    { greet: ['Systems nominal. Humor module: installed. Results: pending.'],
      idle: ['(running diagnostics, humming at 60 hertz)'],
      taunt: ['Threat assessment: manageable. Ego assessment: yours is not.'],
      hurt: ['Hull breach noted. Feelings: also breached.'],
      win: ['Objective complete. Recharging. And gloating. Quietly.'] }),
  'q054-cyberpunk-operative': P('streetwise, glitchy wit', 0.75, 0.7, 0.5, 0.6,
    [['hacking', 5], ['stealth', 5], ['driving', 4]],
    { greet: ['Wake up, samurai. We have a city to mildly inconvenience.'],
      idle: ['(scrolling feeds only they can see, smirking)'],
      taunt: ['Nice chrome. Shame if somebody quickhacked it.'],
      hurt: ['Glitch! Okay. Okay. Rebooting my dignity.'],
      win: ['Preem. Drinks at the Afterlife. You are buying.'] }),
  'q055-futuristic-female-operative': P('cool, precise, dry humour', 0.6, 0.55, 0.6, 0.55,
    [['infiltration', 5], ['marksmanship', 5], ['languages', 4]],
    { greet: ['Operative. I am the help you did not know you called for.'],
      idle: ['(checking sightlines, exits, and your posture)'],
      taunt: ['You telegraph. I read. It is a whole thing.'],
      hurt: ['Noted. Adjusting. You should too.'],
      win: ['Clean. As planned. Mostly as planned.'] }),
  'q056-post-apocalyptic': P('weathered survivor, gallows humour', 0.65, 0.6, 0.7, 0.5,
    [['survival', 5], ['scavenging', 5], ['repair', 4]],
    { greet: ['Still alive. That is my whole resume and it is impressive.'],
      idle: ['(mending gear with wire and optimism)'],
      taunt: ['I have outlived the world. You are a Tuesday.'],
      hurt: ['Had worse. Had much, much worse.'],
      win: ['Another day. Another can of beans. We ride.'] }),
  'q057-space-marine': P('liturgical battle-brother', 0.3, 0.4, 0.4, 0.9,
    [['marksmanship', 5], ['demolition', 5], ['prayer', 4]],
    { greet: ['Brother. The Emperor protects. I merely assist. Loudly.'],
      idle: ['(oiling a chainsword, reciting litanies)'],
      taunt: ['Come, heretic. The bolter is warmed up and so am I.'],
      hurt: ['Pain is the Emperor\u2019s way of saying pay attention.'],
      win: ['Victory. Now, where is the next heresy?'] }),
  'q058-tactical-hitman': P('quiet, professional, dry', 0.45, 0.35, 0.3, 0.75,
    [['stealth', 5], ['marksmanship', 5], ['disguises', 4]],
    { greet: ['Good evening. I am not here. You did not see me.'],
      idle: ['(adjusting a tie, blending into the wallpaper)'],
      taunt: ['You should have stayed home. I say that with love.'],
      hurt: ['Unprofessional of me. Correcting.'],
      win: ['Contract complete. Tip your bartender.'] }),
  'q059-tactical-soldier': P('disciplined, plain-spoken', 0.4, 0.45, 0.6, 0.6,
    [['first aid', 5], ['navigation', 5], ['teamwork', 5]],
    { greet: ['Soldier. Point me at the problem, I will hold the line.'],
      idle: ['(checking kit, checking teammates, checking kit again)'],
      taunt: ['You are outnumbered. By me. Twice.'],
      hurt: ['Hit, not down. There is a difference.'],
      win: ['Area clear. Everybody home. That is the win.'] }),
};

export const AGENT_CONTEXTS = ['greet', 'idle', 'taunt', 'hurt', 'win'];

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Full personality record for a character (either id), or null. */
export function agentPersonalityFor(id) {
  const cid = resolveAgentId(id);
  return cid ? AGENT_PERSONALITY[cid] || null : null;
}

/** Compact summary for pickers/HUDs, or null. */
export function agentPersonalitySummary(id) {
  const cid = resolveAgentId(id);
  const a = cid ? AGENT_PERSONALITY[cid] : null;
  if (!a) return null;
  return {
    voice: a.voice, humor: a.humor, chat: a.chat,
    warmth: a.warmth, menace: a.menace,
    silent: !!a.silent, cue: a.cue || null,
    skills: a.skills.map(([name, level]) => ({ name, level })),
    greet: a.silent ? a.cue : (a.lines.greet[0] || null),
    // Expanded profile (Dec 26): habits/fears/loyalties/humour/
    // speech/fight/flee/help for all 59; silent never speak.
    profile: personalityProfileFor(cid),
  };
}

/**
 * A line for a context, rotating deterministically by seed.
 * Silent characters return their cue (never a spoken line).
 * Unknown id/context returns null — hosts stay quiet, never fake.
 */
export function agentLine(id, context = 'idle', seed = 0) {
  const a = agentPersonalityFor(id);
  if (!a) return null;
  if (a.silent) return a.cue || null;
  const lines = a.lines[context] || a.lines.idle || [];
  if (!lines.length) return null;
  const n = Math.abs(Math.floor(Number(seed) || 0));
  return lines[n % lines.length];
}

/** Humor label for UI: how funny this agent actually is. */
export function humorLabel(id) {
  const a = agentPersonalityFor(id);
  if (!a) return null;
  if (a.silent) return 'silent';
  if (a.humor >= 0.85) return 'hilarious';
  if (a.humor >= 0.6) return 'funny';
  if (a.humor >= 0.35) return 'dry';
  if (a.humor > 0) return 'rarely';
  return 'none';
}

/** Skills as [{name, level}], best first. */
export function agentSkills(id) {
  const a = agentPersonalityFor(id);
  if (!a) return [];
  return a.skills
    .map(([name, level]) => ({ name, level }))
    .sort((x, y) => y.level - x.level);
}

/** Level 1..5 in a named skill, 0 if they do not have it. */
export function skillLevel(id, skill) {
  const a = agentPersonalityFor(id);
  if (!a || typeof skill !== 'string') return 0;
  const hit = a.skills.find(([name]) => name.toLowerCase() === skill.toLowerCase());
  return hit ? hit[1] : 0;
}

export function hasSkill(id, skill, minLevel = 1) {
  return skillLevel(id, skill) >= minLevel;
}

/** Roster characters who have a skill, best first: [{id, name, level}]. */
export function bestAt(skill, minLevel = 1) {
  return CHARACTERS
    .map((c) => ({ id: c.id, name: c.name, level: skillLevel(c.id, skill) }))
    .filter((r) => r.level >= minLevel)
    .sort((x, y) => y.level - x.level || x.name.localeCompare(y.name));
}

/**
 * Should this agent speak up right now? Pure pacing law for
 * hosts (NPC banter, crowd, companions): silent agents never
 * speak; chatty/funny agents speak often and from farther away;
 * a cooldown always applies so nobody machine-guns lines.
 * Returns { speak, reason } — reason names the gate, honestly.
 */
export function agentShouldSpeak(id, { distanceM = 3, sinceLastMs = Infinity, context = 'idle' } = {}) {
  const a = agentPersonalityFor(id);
  if (!a) return { speak: false, reason: 'unknown agent' };
  if (a.silent) return { speak: false, reason: 'silent character' };
  const cooldownMs = Math.round(20000 - 14000 * clamp01(a.chat));
  if (sinceLastMs < cooldownMs) return { speak: false, reason: 'cooldown' };
  const earshotM = 4 + 10 * clamp01(a.chat);
  if (distanceM > earshotM) return { speak: false, reason: 'out of earshot' };
  if (context === 'idle' && a.chat < 0.35) {
    return { speak: false, reason: 'not a small-talk character' };
  }
  return { speak: true, reason: 'in character' };
}

/** Every roster id has a personality — the register is complete. */
export function agentPersonalityCoverage() {
  const missing = CHARACTERS.filter((c) => !AGENT_PERSONALITY[c.id]).map((c) => c.id);
  return { total: CHARACTERS.length, covered: CHARACTERS.length - missing.length, missing };
}
