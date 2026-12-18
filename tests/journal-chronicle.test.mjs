
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  COVERS, PARCHMENT_TONES, JOURNAL_FONTS, PAGE_LAYOUTS, STICKERS,
  promptOfDay, PROMPTS, normalizeCustom, normalizeMeta, parseTags,
  filterEntries, streakCalendar, exportMarkdown, exportJson,
} from '../lib/journal/chronicle.js';
import { JOURNAL_WRAPS } from '../lib/journal/wraps.js';

const entries=[
  {id:'1',title:'Day one',body:'Started.',created_at:'2026-12-15T12:00:00'},
  {id:'2',title:'Day two',body:'Kept going #olympus',created_at:'2026-12-16T12:00:00'},
  {id:'3',title:null,body:'Third day.',created_at:'2026-12-17T12:00:00'},
];
describe('customization', () => {
  it('catalogues present', () => {
    assert.ok(COVERS.length>=6 && PARCHMENT_TONES.length>=5 && JOURNAL_FONTS.length>=4);
    assert.ok(PAGE_LAYOUTS.length>=3 && STICKERS.length>=8);
  });
  it('normalizeCustom validates junk, keeps choices', () => {
    const c=normalizeCustom({cover:'forest',tone:'aged',font:'hand',pageLayout:'minimal',stickers:['star','bogus','star']});
    assert.deepEqual(c,{cover:'forest',tone:'aged',font:'hand',pageLayout:'minimal',stickers:['star']});
    assert.equal(normalizeCustom({cover:'nope'}).cover,'omega-gold');
  });
  it('meta validates mood/weather/tags/photo', () => {
    const m=normalizeMeta({mood:'proud',weather:'snow',tags:'#Family, work',photo:'data:image/jpeg;base64,x',stickers:['moon','nope']});
    assert.equal(m.mood,'proud'); assert.deepEqual(m.tags,['family','work']); assert.ok(m.photo);
    assert.equal(normalizeMeta({photo:'https://x/y.jpg'}).photo,null);
    assert.deepEqual(parseTags('a, #B a'),['a','b']);
  });
});
describe('prompts/streak/search/export', () => {
  it('prompt deterministic per day', () => {
    assert.equal(promptOfDay(new Date('2026-12-17T01:00:00')),promptOfDay(new Date('2026-12-17T23:00:00')));
    assert.ok(PROMPTS.includes(promptOfDay(new Date('2026-12-17T12:00:00'))));
  });
  it('streak calendar counts + month grid', () => {
    const s=streakCalendar(entries,new Date('2026-12-17T12:00:00'));
    assert.equal(s.streak,3); assert.equal(s.longest,3); assert.equal(s.totalDays,3);
    assert.ok(s.cells.some(c=>c&&c.day===17&&c.hasEntry&&c.isToday));
  });
  it('search hits tags/mood/body', () => {
    const meta={'1':{tags:['family'],mood:'proud'}};
    assert.deepEqual(filterEntries(entries,meta,'family').map(e=>e.id),['1']);
    assert.deepEqual(filterEntries(entries,meta,'proud').map(e=>e.id),['1']);
    assert.equal(filterEntries(entries,meta,'').length,3);
  });
  it('export md + json carry meta/custom', () => {
    const meta={'1':{mood:'proud',weather:'snow',tags:['family']}};
    const md=exportMarkdown(entries,meta,{cover:'forest'});
    assert.ok(md.includes('Forest') && md.includes('Mood: Proud') && md.includes('#family'));
    const j=JSON.parse(exportJson(entries,meta,{cover:'forest'}));
    assert.equal(j.custom.cover,'forest'); assert.equal(j.entries[0].meta.mood,'proud');
  });
});
describe('wraps + page wiring', () => {
  it('12 wraps, covers covered, no magenta', () => {
    assert.equal(JOURNAL_WRAPS.length,12);
    for (const c of COVERS) assert.ok(JOURNAL_WRAPS.some(w=>w.id===`cover-${c.id}`),c.id);
    assert.ok(!JSON.stringify(JOURNAL_WRAPS).toLowerCase().includes('magenta'));
  });
  it('page: customize/streak/prompt/export/orbs, subtitle gutter', () => {
    const page=readFileSync(new URL('../app/journal/page.jsx',import.meta.url),'utf8');
    for (const id of ['journal-customize-panel','journal-streak','journal-prompt','journal-export','journal-cover'])
      assert.ok(page.includes(id),id);
    assert.ok(page.includes('paddingRight: 104')); // subtitle clear of master portal
    assert.ok(page.includes('CUSTOM_KEY') && page.includes('META_KEY'));
  });
});
