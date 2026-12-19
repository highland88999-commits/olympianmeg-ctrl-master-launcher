import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { PRICING, PRICING_TERMS, SHOWCASE, FAQS } from '../app/olympus-b2b/content.js';
import { B2B_WRAPS } from '../lib/olympus-b2b/wraps.js';
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
// Merlin-approved friendlier pricing, CAD
const byId=Object.fromEntries(PRICING.map(p=>[p.id,p]));
ok(byId.starter.price==='$750–$1,500','starter price');
ok(byId.business.price==='$2,500–$5,000','business price');
ok(byId.custom.price==='Quoted','custom quoted');
ok(byId.care.price.includes('$49–$149/mo')&&byId.care.price.includes('$75/hr'),'care+consulting');
ok(PRICING.every(p=>p.unit.includes('CAD')),'all CAD');
ok(PRICING_TERMS.some(t=>/payment plans/i.test(t)),'payment plans');
ok(PRICING_TERMS.some(t=>/fixed written quote/i.test(t)),'fixed quote');
ok(PRICING_TERMS.some(t=>/own the code/i.test(t)),'owns code');
ok(FAQS[0].a.includes('$750'),'faq pricing matches');
// Two bottom websites deleted everywhere on page/content
const page=readFileSync(new URL('../app/olympus-b2b/page.jsx',import.meta.url),'utf8');
const content=readFileSync(new URL('../app/olympus-b2b/content.js',import.meta.url),'utf8');
for(const dead of ['nexusvortex.ca','thevortex.world','LIVE_PROJECTS']) ok(!page.includes(dead)&&!content.includes(dead),'deleted '+dead);
// Showcase = Olympus itself, internal real routes only
ok(SHOWCASE.length>=6,'showcase size');
ok(SHOWCASE.every(p=>p.href.startsWith('/')),'internal links only');
for(const p of SHOWCASE){ const route=p.href.split('?')[0]; if(route!=='/') ok(existsSync(new URL('../app'+route,import.meta.url)),'route exists '+route); }
// Ghost fix + orbs
ok(!page.includes('backdrop-blur'),'no backdrop blur');
ok(!/bg-black\/\d/.test(page),'no translucent black panels');
ok(page.includes('function Orb'),'circle orb component');
ok(page.includes("b2bWrapStyle('pricing-card')")&&page.includes("b2bWrapStyle('showcase-plate')"),'wraps wired');
// Wrap package
ok(B2B_WRAPS.length===12,'12 wraps');
ok(new Set(B2B_WRAPS.map(w=>w.id)).size===12,'unique wrap ids');
ok(B2B_WRAPS.every(w=>w.planned_path.startsWith('public/textures/olympus-b2b/')),'planned paths');
ok(PRICING.every(p=>B2B_WRAPS.some(w=>w.id===p.orb)),'pricing orbs have wraps');
const { INQUIRY_EMAIL, buildMailto, buildInquiry } = await import('../app/olympus-b2b/inquiry.js');
ok(INQUIRY_EMAIL==='olympiannexus@gmail.com','exact B2B inbox');
const mailto=buildMailto({name:'Jane',contact:'jane@example.com',service:'Web Builds',details:'A site please'});
ok(mailto.startsWith('mailto:olympiannexus@gmail.com?'),'mailto recipient exact');
const u=new URL(mailto);
ok(u.searchParams.get('subject').includes('Web Builds'),'mailto subject');
ok(u.searchParams.get('body').includes('jane@example.com'),'mailto body carries contact');
ok(u.searchParams.get('body').includes('olympiannexus@gmail.com'),'body names inbox');
ok(buildInquiry({name:'Jane',contact:'x',service:'y',details:'z'}).includes('olympiannexus@gmail.com'),'inquiry footer inbox');
ok(page.includes('buildMailto(form)'),'Send orb wired to mailto');
console.log(`olympus-b2b ${n}/${n} pass`);
// (email routing assertions appended Dec 19)
