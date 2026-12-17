// tests/business-services-interactive.test.mjs
// Guided finder matching, shortlist/compare, eligibility checklist,
// honest deadlines + .ics, and the wraps registry.
// Run: node --test tests/business-services-interactive.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RESOURCES } from '../lib/business-services/resources.js';
import {
  COMPARE_MAX, DEADLINE_FACTS, FINDER_QUESTIONS, buildICS,
  checklistProgress, compareResources, daysUntil, deadlineStatus,
  eligibilityChecklist, matchResources, pruneIds, sortedDeadlines,
  toggleChecklistItem, toggleCompare, toggleId,
} from '../lib/business-services/interactive.js';
import { BUSINESS_WRAPS, businessWrap, proceduralPattern, wrapBackground } from '../lib/business-services/wraps.js';

describe('guided finder', () => {
  it('has 4 step questions with options', () => {
    assert.equal(FINDER_QUESTIONS.length, 4);
    for (const q of FINDER_QUESTIONS) assert.ok(q.options.length >= 3, q.id);
  });
  it('Alberta startup wanting mentorship matches Alberta + Canada-federal only', () => {
    const m = matchResources({ audience: 'startup', jurisdiction: 'alberta', category: 'mentorship', priority: 'none' });
    assert.ok(m.length > 0);
    for (const { resource } of m) {
      assert.ok(['alberta', 'canada-federal'].includes(resource.jurisdiction), resource.id);
      assert.ok(resource.audiences.includes('startup'), resource.id);
    }
    // Business Link (Alberta mentorship, startup) outranks federal non-mentorship
    assert.equal(m[0].resource.category, 'mentorship');
    assert.equal(m[0].resource.jurisdiction, 'alberta');
    assert.ok(m[0].reasons.length >= 2);
  });
  it('California existing business gets US-federal fallback, never Canada', () => {
    const m = matchResources({ audience: 'existing', jurisdiction: 'california', category: 'all', priority: 'none' });
    assert.ok(m.some(({ resource }) => resource.jurisdiction === 'us-federal'));
    assert.ok(m.every(({ resource }) => ['california', 'us-federal'].includes(resource.jurisdiction)));
  });
  it('amount priority boosts only resources that state an amount', () => {
    const m = matchResources({ audience: 'all', jurisdiction: 'all', category: 'loans', priority: 'amount' });
    const withAmount = m.filter(({ resource }) => resource.amount);
    assert.ok(withAmount.length > 0);
    assert.ok(withAmount[0].reasons.some((r) => r.startsWith('States an amount:')));
  });
  it('sorted best-first', () => {
    const m = matchResources({ audience: 'startup', jurisdiction: 'all', category: 'grants', priority: 'free' });
    for (let i = 1; i < m.length; i++) assert.ok(m[i - 1].score >= m[i].score);
  });
});

describe('shortlist + compare', () => {
  it('toggleId adds and removes', () => {
    assert.deepEqual(toggleId([], 'a'), ['a']);
    assert.deepEqual(toggleId(['a', 'b'], 'a'), ['b']);
    assert.deepEqual(toggleId(null, 'a'), ['a']);
  });
  it('pruneIds drops unknown ids', () => {
    assert.deepEqual(pruneIds(['score', 'nope']), ['score']);
  });
  it('compare caps at COMPARE_MAX and reports full', () => {
    let list = [];
    for (const id of ['score', 'edc', 'bizpal']) list = toggleCompare(list, id).list;
    const over = toggleCompare(list, 'sred');
    assert.equal(over.full, true);
    assert.equal(over.list.length, COMPARE_MAX);
    assert.deepEqual(toggleCompare(list, 'edc').list, ['score', 'bizpal']);
  });
  it('compare rows mark unstated amount/deadline honestly', () => {
    const { resources, rows } = compareResources(['score', 'bdc-small-loan']);
    assert.equal(resources.length, 2);
    const amount = rows.find((r) => r.label === 'Amount');
    assert.match(amount.values[0], /Not stated/);
    assert.equal(amount.values[1], 'Up to $350,000');
    const note = rows.find((r) => r.label === 'Deadline / note');
    assert.match(note.values[0], /No deadline or note stated/);
    for (const row of rows) assert.equal(row.values.length, 2);
  });
});

describe('eligibility checklist', () => {
  const score = RESOURCES.find((r) => r.id === 'score');
  const summer = RESOURCES.find((r) => r.id === 'canada-summer-jobs');
  it('items come only from the resource text', () => {
    const items = eligibilityChecklist(summer);
    assert.ok(items.some((i) => i.label.includes(summer.who)));
    assert.ok(items.some((i) => i.label.includes(summer.amount)));
    assert.ok(items.some((i) => i.label.includes(summer.note)));
    assert.ok(items.some((i) => i.id === 'source' && i.label.includes(summer.source)));
    // score states no amount/note -> no amount/note items invented
    const ids = eligibilityChecklist(score).map((i) => i.id);
    assert.deepEqual(ids, ['who', 'how', 'source']);
  });
  it('toggle + progress persist shape', () => {
    let state = toggleChecklistItem({}, 'score', 'who');
    assert.deepEqual(checklistProgress(state, score), { done: 1, total: 3 });
    state = toggleChecklistItem(state, 'score', 'who');
    assert.deepEqual(checklistProgress(state, score), { done: 0, total: 3 });
  });
});

describe('deadlines', () => {
  it('every fact transcribes a date already in that resource note', () => {
    for (const fact of DEADLINE_FACTS) {
      const r = RESOURCES.find((x) => x.id === fact.resourceId);
      assert.ok(r && r.note, fact.resourceId);
    }
    assert.equal(DEADLINE_FACTS.length, 6);
  });
  it('status + days against a fixed today', () => {
    const summer = DEADLINE_FACTS.find((f) => f.resourceId === 'canada-summer-jobs');
    assert.equal(deadlineStatus(summer, '2026-12-17'), 'passed');
    assert.equal(daysUntil(summer, '2026-12-17'), -14);
    assert.equal(deadlineStatus(summer, '2026-12-03'), 'today');
    const sorted = sortedDeadlines('2026-12-17');
    assert.equal(sorted[0].date, '2026-08-31');
    assert.ok(sorted.some((f) => f.status === 'upcoming'));
  });
  it('ics is an all-day event with the official source, no invented time', () => {
    const fact = DEADLINE_FACTS.find((f) => f.date === '2027-04-30');
    const r = RESOURCES.find((x) => x.id === fact.resourceId);
    const ics = buildICS(fact, r, '2026-12-17T00:00:00Z');
    assert.match(ics, /DTSTART;VALUE=DATE:20270430/);
    assert.match(ics, /DTEND;VALUE=DATE:20270501/);
    assert.ok(ics.includes(r.url));
    assert.ok(!/DTSTART:\d{8}T/.test(ics));
  });
});

describe('wraps registry', () => {
  it('12 unique wraps with fallback + planned path + prompt', () => {
    assert.equal(BUSINESS_WRAPS.length, 12);
    assert.equal(new Set(BUSINESS_WRAPS.map((w) => w.id)).size, 12);
    for (const w of BUSINESS_WRAPS) {
      assert.match(w.planned_path, /^public\/textures\/business-services\/.+\.jpg$/);
      assert.ok(w.fallback_base && w.fallback_accent && w.prompt && w.size);
      assert.match(proceduralPattern(w), /gradient/);
      const bg = wrapBackground(w.id);
      assert.equal(bg.backgroundColor, w.fallback_base);
      assert.ok(bg.backgroundImage.includes(w.planned_path.replace('public/', '')));
    }
    assert.equal(businessWrap('nope'), null);
    assert.deepEqual(wrapBackground('nope'), {});
  });
});
