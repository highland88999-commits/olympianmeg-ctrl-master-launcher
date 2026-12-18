// lib/job-board/interactive.js — guided finder, shortlist, compare,
// application tracker/checklist, deadline reminders and saved-search
// alerts for the Omega Job Board. Pure, so node tests exercise it
// directly. Same suite as Business Services / Education / Housing,
// adapted to job postings.
//
// Honesty rules: reasons and checklist items come ONLY from fields a
// posting actually carries (title, company, location, type, category,
// salary, postedAt, source, url, description). Postings state no
// application deadline in this data, so none is invented — a deadline
// reminder uses a date the user sets from the source posting, and the
// page says so. Saved-search "alerts" are in-page only: when a saved
// search runs again, postings whose ids were not seen last time are
// flagged NEW. No email, text or push alert. The board never takes
// the application — Apply always opens the source's own posting.

// --- guided finder -----------------------------------------------------------

export const FINDER_QUESTIONS = Object.freeze([
  {
    id: 'work',
    prompt: 'What kind of work are you looking for?',
    options: [
      { value: 'trades', label: 'Skilled trades' },
      { value: 'healthcare', label: 'Healthcare' },
      { value: 'hospitality-food', label: 'Hospitality & food' },
      { value: 'transport-logistics', label: 'Driving & transport' },
      { value: 'retail-sales', label: 'Retail & sales' },
      { value: '', label: 'Anything — show me all' },
    ],
  },
  {
    id: 'type',
    prompt: 'How much work do you want?',
    options: [
      { value: 'full-time', label: 'Full-time' },
      { value: 'part-time', label: 'Part-time' },
      { value: 'contract', label: 'Contract' },
      { value: '', label: 'Any type' },
    ],
  },
  {
    id: 'place',
    prompt: 'Where do you want to work?',
    options: [
      { value: 'near', label: 'Near home' },
      { value: 'remote', label: 'Remote / from home' },
      { value: 'anywhere', label: 'Anywhere' },
    ],
  },
  {
    id: 'pay',
    prompt: 'What is the least pay you will take?',
    // Values are $/hr floors, plain guideposts stated on the page.
    options: [
      { value: '0', label: 'No floor — show me everything' },
      { value: '18', label: 'At least $18/hr' },
      { value: '25', label: 'At least $25/hr' },
      { value: '35', label: 'At least $35/hr' },
    ],
  },
]);

/** Translate finder answers into search controls. */
export function finderToSearch(answers = {}) {
  return {
    category: answers.work || '',
    jobType: ['full-time', 'part-time', 'contract', 'temporary'].includes(answers.type) ? answers.type : '',
    remoteOnly: answers.place === 'remote',
    radiusId: answers.place === 'anywhere' || answers.place === 'remote' ? 'anywhere' : '25',
    minSalary: answers.pay && answers.pay !== '0' ? String(answers.pay) : '',
  };
}

/** Hourly equivalent of a stated salary, or null when unstated. */
export function hourlyPay(salary) {
  if (!salary || salary.min == null || !Number.isFinite(Number(salary.min))) return null;
  const min = Number(salary.min);
  if (salary.unit === 'year') return min / 2080;
  if (salary.unit === 'month') return min / 173;
  if (salary.unit === 'week') return min / 40;
  return min; // hour, or unit unstated — treated as the stated number
}

/**
 * Score postings against finder answers, best first, each with
 * plain-English reasons from its own data. A posting under the pay
 * floor is dropped ONLY when it actually states pay — unstated pay
 * is never treated as zero or as under the floor; it stays, with
 * the reason saying pay is not listed.
 */
export function matchJobs(answers = {}, jobs = []) {
  const floor = answers.pay ? Number(answers.pay) : 0;
  const out = [];
  for (const job of jobs) {
    if (!job || !job.id) continue;
    if (answers.work && job.category && job.category !== answers.work) continue;
    if (answers.type && job.type && job.type !== answers.type) continue;
    if (answers.place === 'remote' && job.location && job.location.remote === false) continue;
    const hourly = hourlyPay(job.salary);
    if (floor > 0 && hourly != null && hourly < floor) continue;
    const reasons = [];
    let score = 0;
    if (answers.work && job.category === answers.work) { reasons.push('The kind of work you picked'); score += 3; }
    if (answers.type && job.type === answers.type) { reasons.push(job.type.replace('-', ' ')); score += 2; }
    if (job.location && job.location.remote) { reasons.push('Remote — no commute'); score += 2; }
    if (floor > 0 && hourly != null) { reasons.push('Meets your pay floor'); score += 3; }
    else if (hourly == null) reasons.push('Pay not listed — check the posting');
    if (job.company) reasons.push(job.company);
    out.push({ job, score, reasons });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
}

// --- shortlist (full snapshots, so saves survive a new search) --------------

export const SHORTLIST_KEY = 'olympus:job-board:shortlist';
export const LEGACY_SAVED_KEY = 'olympus:job-board:saved';
export const COMPARE_KEY = 'olympus:job-board:compare';
export const SAVED_SEARCHES_KEY = 'olympus:job-board:saved-searches';
export const TRACKER_KEY = 'olympus:job-board:tracker';
export const MAX_COMPARE = 3;

/** Keep only the fields the page renders — a snapshot, not a copy of the source. */
export function jobSnapshot(job) {
  if (!job || !job.id) return null;
  return {
    id: job.id,
    title: job.title || 'Untitled job',
    company: job.company || null,
    location: job.location || null,
    type: job.type || null,
    category: job.category || null,
    salary: job.salary || null,
    description: job.description || null,
    source: job.source || null,
    postedAt: job.postedAt || null,
    url: job.url || null,
    attribution: job.attribution || null,
    savedAt: new Date().toISOString(),
  };
}

export function toggleShortlist(shortlist = [], job) {
  const snap = jobSnapshot(job);
  if (!snap) return shortlist;
  return shortlist.some((j) => j.id === snap.id)
    ? shortlist.filter((j) => j.id !== snap.id)
    : [snap, ...shortlist];
}

/** Compare holds at most MAX_COMPARE ids; a 4th add is refused, not swapped. */
export function toggleCompare(compare = [], jobId) {
  if (!jobId) return { compare, refused: false };
  if (compare.includes(jobId)) {
    return { compare: compare.filter((id) => id !== jobId), refused: false };
  }
  if (compare.length >= MAX_COMPARE) return { compare, refused: true };
  return { compare: [...compare, jobId], refused: false };
}

// --- saved searches + honest in-page alerts ----------------------------------

export function searchSignature(criteria = {}) {
  return [
    criteria.keyword || '', criteria.category || '', criteria.jobType || '',
    criteria.radiusId || '', criteria.minSalary || '',
    criteria.remoteOnly ? 'remote' : '', criteria.place || '',
  ].join('|');
}

export function makeSavedSearch(criteria = {}, seenIds = [], now = new Date()) {
  return {
    id: `search-${now.getTime()}`,
    name: criteria.name || defaultSearchName(criteria),
    criteria: { ...criteria },
    seenIds: [...seenIds],
    savedAt: now.toISOString(),
    lastCheckedAt: now.toISOString(),
  };
}

export function defaultSearchName(criteria = {}) {
  const what = criteria.keyword || criteria.category || 'Jobs';
  const place = criteria.place ? ` near ${criteria.place}` : criteria.remoteOnly ? ', remote' : '';
  const type = criteria.jobType ? `, ${criteria.jobType}` : '';
  return `${what}${place}${type}`;
}

/**
 * Which of these postings are new to a saved search? Returns the new
 * ids and the updated saved search (seen set + last-checked time).
 * This is the whole "alert": flagged on this page when the search
 * runs again. Nothing is emailed or pushed.
 */
export function checkSavedSearch(saved, jobs = [], now = new Date()) {
  const seen = new Set(saved?.seenIds || []);
  const newIds = jobs.filter((j) => j && j.id && !seen.has(j.id)).map((j) => j.id);
  const updated = {
    ...saved,
    seenIds: [...new Set([...seen, ...jobs.map((j) => j && j.id).filter(Boolean)])],
    lastCheckedAt: now.toISOString(),
  };
  return { newIds, updated };
}

// --- application tracker + checklist + deadline reminders --------------------

export const TRACKER_STAGES = Object.freeze([
  { id: 'interested', label: 'Interested' },
  { id: 'applied', label: 'Applied' },
  { id: 'interview', label: 'Interview' },
  { id: 'offer', label: 'Offer' },
  { id: 'closed', label: 'Closed' },
]);

/** One tracker entry: snapshot + stage + user-set deadline + checks. */
export function makeTrackerEntry(job, now = new Date()) {
  const snap = jobSnapshot(job);
  if (!snap) return null;
  return {
    ...snap,
    stage: 'interested',
    deadline: null, // user-set from the source posting; never invented
    checks: {},
    trackedAt: now.toISOString(),
  };
}

export function toggleTracker(tracker = [], job, now = new Date()) {
  if (!job || !job.id) return tracker;
  if (tracker.some((t) => t.id === job.id)) return tracker.filter((t) => t.id !== job.id);
  const entry = makeTrackerEntry(job, now);
  return entry ? [entry, ...tracker] : tracker;
}

export function updateTrackerEntry(tracker = [], jobId, patch = {}) {
  return tracker.map((t) => (t.id === jobId ? { ...t, ...patch } : t));
}

/**
 * Plain application checklist for one posting. Items that depend on
 * facts the posting does not state are phrased as questions to check
 * on the source posting, never as facts.
 */
export function checklistFor(job) {
  if (!job) return [];
  const items = [
    { id: 'posting', label: 'Read the full posting on the source site before applying' },
    { id: 'resume', label: 'Tailor your resume to the skills this posting asks for' },
    { id: 'cover', label: 'Write a short cover note naming the job and why you fit' },
  ];
  items.push(hourlyPay(job.salary) != null
    ? { id: 'pay', label: 'Confirm the pay, hours and start date are still current' }
    : { id: 'pay', label: 'Check the posting for pay — this listing does not state it' });
  if (job.location && job.location.remote) {
    items.push({ id: 'remote', label: 'Confirm it is fully remote and where you must live to do it' });
  } else {
    items.push({ id: 'commute', label: 'Check the commute and shift times work for you' });
  }
  items.push(
    { id: 'deadline', label: 'Note the closing date from the posting and set your reminder below' },
    { id: 'apply', label: 'Apply on the source site, then move this to Applied' },
    { id: 'followup', label: 'Follow up politely if you hear nothing in a week or two' },
  );
  return items;
}

/**
 * Days until a user-set deadline (whole days, negative = past).
 * Null when no deadline is set or the date is not a real date.
 */
export function deadlineDays(deadline, now = new Date()) {
  if (!deadline) return null;
  const t = new Date(`${deadline}T12:00:00`).getTime();
  if (!Number.isFinite(t)) return null;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12).getTime();
  return Math.round((t - start) / 86400000);
}

export function deadlineLabel(deadline, now = new Date()) {
  const days = deadlineDays(deadline, now);
  if (days == null) return null;
  if (days < 0) return `Deadline passed ${-days} day${days === -1 ? '' : 's'} ago`;
  if (days === 0) return 'Deadline is today';
  if (days === 1) return 'Deadline is tomorrow';
  return `Deadline in ${days} days`;
}

/**
 * A one-event .ics reminder for a user-set deadline, so the phone
 * calendar does the reminding. Returns null without a real deadline.
 * The date is the user's, from the source posting — never invented.
 */
export function deadlineIcs(entry, now = new Date()) {
  if (!entry || deadlineDays(entry.deadline, now) == null) return null;
  const day = entry.deadline.replace(/-/g, '');
  const stamp = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const title = `Apply by today: ${entry.title}${entry.company ? ` — ${entry.company}` : ''}`;
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Olympus Job Board//Deadline Reminder//EN',
    'BEGIN:VEVENT',
    `UID:job-board-${entry.id}@olympusverse.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${day}`,
    `SUMMARY:${esc(title)}`,
    entry.url ? `DESCRIPTION:${esc(`Posting: ${entry.url}`)}` : 'DESCRIPTION:Apply on the source posting.',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
