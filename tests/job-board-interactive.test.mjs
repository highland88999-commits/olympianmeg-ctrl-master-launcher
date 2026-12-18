
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FINDER_QUESTIONS, finderToSearch, hourlyPay, matchJobs,
  toggleShortlist, toggleCompare, MAX_COMPARE,
  makeSavedSearch, checkSavedSearch, searchSignature,
  toggleTracker, updateTrackerEntry, checklistFor,
  deadlineDays, deadlineLabel, deadlineIcs,
} from '../lib/job-board/interactive.js';
import { JOB_BOARD_WRAPS } from '../lib/job-board/wraps.js';

const jobs = [
  { id:'a', title:'Welder', company:'Acme', category:'trades', type:'full-time', salary:{min:30,unit:'hour'}, location:{city:'Redwater',remote:false}, url:'https://x/a', source:'test' },
  { id:'b', title:'Cook', company:'Diner', category:'hospitality-food', type:'part-time', salary:null, location:{remote:true}, url:'https://x/b' },
  { id:'c', title:'Helper', category:'trades', type:'full-time', salary:{min:15,unit:'hour'}, location:{remote:false} },
];

describe('job-board finder', () => {
  it('questions + translation', () => {
    assert.equal(FINDER_QUESTIONS.length, 4);
    assert.deepEqual(finderToSearch({work:'trades',type:'full-time',place:'remote',pay:'25'}),
      {category:'trades',jobType:'full-time',remoteOnly:true,radiusId:'anywhere',minSalary:'25'});
    assert.equal(finderToSearch({pay:'0'}).minSalary,'');
  });
  it('hourlyPay converts, unstated null', () => {
    assert.equal(hourlyPay({min:30,unit:'hour'}),30);
    assert.equal(hourlyPay({min:41600,unit:'year'}),20);
    assert.equal(hourlyPay(null),null);
  });
  it('matchJobs: pay floor drops only stated pay, reasons honest', () => {
    const out = matchJobs({work:'trades',pay:'25'}, jobs);
    assert.deepEqual(out.map(x=>x.job.id),['a']);
    const all = matchJobs({pay:'25'}, jobs);
    assert.ok(all.some(x=>x.job.id==='b')); // unstated pay stays
    assert.ok(all.find(x=>x.job.id==='b').reasons.join(' ').includes('Pay not listed'));
  });
});
describe('shortlist/compare/saved', () => {
  it('snapshot survives, toggle removes', () => {
    const s = toggleShortlist([], jobs[0]);
    assert.equal(s[0].title,'Welder'); assert.ok(s[0].savedAt);
    assert.equal(toggleShortlist(s, jobs[0]).length,0);
  });
  it('compare max 3, 4th refused', () => {
    let c=[]; for (const id of ['a','b','c']) c=toggleCompare(c,id).compare;
    const r=toggleCompare(c,'d'); assert.equal(r.refused,true); assert.equal(r.compare.length,MAX_COMPARE);
    assert.equal(toggleCompare(c,'a').compare.length,2);
  });
  it('saved search NEW flagging', () => {
    const saved=makeSavedSearch({keyword:'welder',place:'Redwater'},['a'],new Date('2026-12-17T12:00:00'));
    assert.ok(saved.name.includes('welder'));
    const {newIds,updated}=checkSavedSearch(saved,jobs);
    assert.deepEqual(newIds,['b','c']); assert.equal(updated.seenIds.length,3);
    assert.equal(searchSignature({keyword:'x'}),searchSignature({keyword:'x'}));
  });
});
describe('tracker/checklist/deadline', () => {
  it('toggle + patch stage/deadline/checks', () => {
    let t=toggleTracker([],jobs[0]); assert.equal(t[0].stage,'interested'); assert.equal(t[0].deadline,null);
    t=updateTrackerEntry(t,'a',{stage:'applied',deadline:'2026-12-20',checks:{resume:true}});
    assert.equal(t[0].stage,'applied'); assert.equal(toggleTracker(t,jobs[0]).length,0);
  });
  it('checklist honest about unstated pay, no invented deadline', () => {
    assert.ok(checklistFor(jobs[1]).some(i=>i.label.includes('does not state')));
    assert.ok(checklistFor(jobs[0]).some(i=>i.id==='deadline'));
  });
  it('deadline label + ics only with user date', () => {
    const now=new Date('2026-12-17T12:00:00');
    assert.equal(deadlineDays('2026-12-20',now),3);
    assert.equal(deadlineLabel('2026-12-17',now),'Deadline is today');
    assert.equal(deadlineIcs({id:'a',title:'Welder',deadline:null},now),null);
    const ics=deadlineIcs({id:'a',title:'Welder',company:'Acme',deadline:'2026-12-20',url:'https://x/a'},now);
    assert.ok(ics.includes('DTSTART;VALUE=DATE:20261220')); assert.ok(ics.includes('BEGIN:VALARM'));
  });
});
describe('wraps + page wiring', () => {
  it('12 wraps unique, no magenta', () => {
    assert.equal(JOB_BOARD_WRAPS.length,12);
    assert.equal(new Set(JOB_BOARD_WRAPS.map(w=>w.id)).size,12);
    assert.ok(!JSON.stringify(JOB_BOARD_WRAPS).toLowerCase().includes('magenta'));
  });
  it('page: suite sections, orbs, sources behind INFO, no rectangle buttons', () => {
    const page=readFileSync(new URL('../app/job-board/page.jsx',import.meta.url),'utf8');
    for (const id of ['guided-finder','shortlist-panel','compare-panel','tracker-panel','saved-searches-panel','job-board-info-panel'])
      assert.ok(page.includes(id),id);
    assert.ok(!page.includes('buttonPrimary') && !page.includes('styles.chip'));
    assert.ok(page.includes('showInfo ?'));
  });
});
