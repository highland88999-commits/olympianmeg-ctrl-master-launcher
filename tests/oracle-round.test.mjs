// Oracle round Dec 19 2026: wiring, honesty, wraps, UI states.
import { readFileSync } from 'node:fs';
import {
  ORACLE_FEE_CENTS, oracleFeeCents, validateOracleRequest,
  oracleTransition, oracleMuseHref, oracleMusePrompt, ORACLE_BOUNTY_NOTE,
} from '../lib/oracle/constants.js';
import { ORACLE_WRAPS, oracleWrapStyle, oracleWrapAccent } from '../lib/oracle/wraps.js';

let pass = 0, fail = 0;
const t = (name, cond) => { if (cond) pass++; else { fail++; console.error('FAIL:', name); } };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const good = { title: 'Zero-gravity gardening', description: 'Plants floating in a glass dome world.', god_category: 'artemis', bounty_cents: 2500 };
t('valid submission', validateOracleRequest(good).ok);
t('short description rejected', !validateOracleRequest({ ...good, description: 'short' }).ok);
t('empty description rejected', !validateOracleRequest({ ...good, description: '' }).ok);
t('zero bounty allowed', validateOracleRequest({ ...good, bounty_cents: 0 }).ok);
t('variable costs need confirmation', !validateOracleRequest({ ...good, costs_variable: true }).ok);
t('variable costs confirmed ok', validateOracleRequest({ ...good, costs_variable: true, costs_confirmed: true }).ok);
t('fee $1', ORACLE_FEE_CENTS === 100 && oracleFeeCents(599) === 100 && oracleFeeCents(50) === 50);
t('bounty note honest no charge today', /Nothing is charged today/.test(ORACLE_BOUNTY_NOTE));

t('approve pending', oracleTransition('approve', 'pending').to === 'approved');
t('decline pending', oracleTransition('decline', 'pending').to === 'declined');
t('build approved', oracleTransition('build', 'approved').to === 'built');
t('build pending refused', !oracleTransition('build', 'pending').ok);
t('approve built refused', !oracleTransition('approve', 'built').ok);
t('unknown action refused', !oracleTransition('explode', 'pending').ok);

const href = oracleMuseHref({ title: 'Taco world', description: 'A world of tacos to explore.', god_category: 'HERMES' });
t('muse href carries draft', href.startsWith('/human-ai?ask=') && decodeURIComponent(href).includes('Taco world'));
t('muse prompt honest paste-back', /paste into the form/.test(oracleMusePrompt({})));

t('12 wraps', ORACLE_WRAPS.length === 12);
t('wrap paths planned', ORACLE_WRAPS.every((w) => w.planned_path.startsWith('public/textures/oracle/') && w.prompt && !/magenta/i.test(w.prompt)));
t('wrap style opaque base', oracleWrapStyle('hero-plate').background.includes('#070d24'));
t('wrap accent', oracleWrapAccent('muse-orb') === '#e879f9');

const page = read('app/oracle/page.jsx');
const mine = read('app/oracle/mine/page.jsx');
const review = read('app/oracle/review/page.jsx');
const api = read('app/api/oracle/requests/route.js');
const patch = read('app/api/oracle/requests/[id]/route.js');
const server = read('lib/oracle/server.js');
const humanAi = read('app/human-ai/page.tsx');

t('no backdrop blur ghost', ![page, mine, review].some((s) => /backdropFilter|backdrop-blur/.test(s)));
t('no translucent card plates', ![page, mine, review].some((s) => /rgba\(16,22,48,0/.test(s)));
t('circle orbs everywhere', [page, mine, review].every((s) => s.includes('OracleOrb')));
t('no rectangle CTA', !page.includes('Talk to Muse to request a program →'));
t('muse honest copy', /Filing happens here/.test(page) && !/she files it/.test(page));
t('catalog error distinct from empty', /not the same as empty/.test(page) && /Nothing approved yet/.test(page));
t('signed out truth main', /You are signed out/.test(page));
t('mine signed out truth', /You are signed out, so your requests cannot be shown/.test(mine));
t('mine truly none + orb', /haven&apos;t requested anything yet/.test(mine) && /Request a program/.test(mine));
t('mine status bounty date', /oracleStatusLabel/.test(mine) && /Bounty/.test(mine) && /Filed/.test(mine));
t('review pin bar + headers', review.includes('OwnerPinBar') && review.includes('ownerPinHeaders'));
t('review states exclusive', /state === 'loading'/.test(review) && /state === 'denied'/.test(review) && /state === 'pin'/.test(review));
t('review decline note client', /Give a short reason first/.test(review));
t('api review pin enforced', api.includes('requireOwnerPin(req, reviewer)'));
t('patch pin enforced', patch.includes('requireOwnerPin(req, reviewer)'));
t('reviewer both accounts via owner', server.includes('requireOwner(req, admin)') && /both of Merlin/.test(server));
t('totals whole queue', /Totals count the WHOLE queue/.test(api));
t('duplicate filing guard', /already have that request in the queue/.test(api));
t('costs stored honest warning', /costsStored/.test(api) && /could not be stored yet/.test(api));
t('setup pending honest 503', /oracle_setup_pending/.test(api));
t('decline note server required', /requester sees your note/.test(patch));
t('transition guard in update', patch.includes(".eq('status', current.status)"));
t('human-ai ask prefill', humanAi.includes("get('ask')") && humanAi.includes('setInput(ask.slice(0, 2000))'));

console.log(`oracle-round: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
