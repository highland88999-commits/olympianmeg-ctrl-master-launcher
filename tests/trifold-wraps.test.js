// Golden wraps: 14 interface + 80 story heroes (11 editions, Dec 19 2026 inventory).
import { TRIFOLD_INTERFACE_WRAPS, TRIFOLD_STORY_INVENTORY, TRIFOLD_STORY_WRAP_COUNT, storyWrapPath, trifoldWrap } from '../lib/trifold/wraps.js';
let p=0,f=0; const t=(n,c)=>c?p++:(f++,console.error('FAIL',n));
t('interface 14', TRIFOLD_INTERFACE_WRAPS.length===14);
t('stories 80', TRIFOLD_STORY_WRAP_COUNT===80);
t('inventory sums 80', TRIFOLD_STORY_INVENTORY.reduce((a,e)=>a+e.stories,0)===80);
t('editions 11', TRIFOLD_STORY_INVENTORY.length===11);
t('unique interface ids', new Set(TRIFOLD_INTERFACE_WRAPS.map(w=>w.id)).size===14);
t('story path', storyWrapPath(15,0)==='/textures/trifold/stories/issue-15-story-1.jpg');
t('sample path', storyWrapPath(0,2)==='/textures/trifold/stories/issue-0-story-3.jpg');
t('golden no magenta', TRIFOLD_INTERFACE_WRAPS.every(w=>!JSON.stringify(w).toLowerCase().includes('magenta')));
t('read orb exists', !!trifoldWrap('read-orb'));
console.log(`trifold-wraps ${p}/${p+f}`); if(f)process.exit(1);
