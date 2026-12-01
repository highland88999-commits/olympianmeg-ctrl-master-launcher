// ARES command space — Unified Memory Store (ROUND 5).
//
// Two kinds of memory, both honest about where they live:
//
//   * SHORT-TERM working memory is the task itself: the direction,
//     the inputs, the result, and the tasks already running. The
//     route passes that as context (taskContext); nothing extra is
//     stored for it.
//   * LONG-TERM memory is notes: small records saved under a key
//     ("miles-vault", "apple-count", ...), kept in the EXISTING
//     ares_command_tasks table as rows of kind 'memory-note' — no new
//     table. A note row carries the key as its direction and
//     { note, tags } as its inputs; its result holds the same note
//     back for the reader. Notes are never tasks: GET lists them
//     separately under `memory`, and the task count never counts them.
//
// The db functions take the Supabase client the route already holds
// (db.from(...)); tests pass a fake with the same shape. Nothing here
// invents a row: a save that fails returns null, a recall that fails
// returns an empty list.

export const MEMORY_KIND = 'memory-note';

// The row shape for a note, ready to insert. Status is 'done' — a
// note is finished the moment it is saved; it never runs as a task.
export function noteRecord({ id, agentId, key, note, tags } = {}) {
  const now = new Date().toISOString();
  return {
    id: id || (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.randomUUID ? globalThis.crypto.randomUUID() : `note-${Date.now()}`),
    agent_id: agentId || 'orchestrator',
    direction: String(key || '').trim(),
    kind: MEMORY_KIND,
    inputs: {
      note: String(note || ''),
      tags: Array.isArray(tags) ? tags.map(String) : [],
    },
    fleet: 1,
    fleet_provisioned: 0,
    status: 'done',
    needs: null,
    result: { note: String(note || ''), tags: Array.isArray(tags) ? tags.map(String) : [] },
    created_by: 'owner',
    created_at: now,
    updated_at: now,
  };
}

// A table row back into a plain note, or null when the row is not a
// note at all (wrong kind, or no note in it).
export function noteFromRow(row) {
  if (!row || typeof row !== 'object') return null;
  if (row.kind !== MEMORY_KIND) return null;
  const inputs = row.inputs && typeof row.inputs === 'object' ? row.inputs : {};
  const note = typeof inputs.note === 'string' ? inputs.note : (row.result && typeof row.result.note === 'string' ? row.result.note : '');
  if (!note) return null;
  return {
    id: row.id || null,
    agent: row.agent_id || null,
    key: row.direction || '',
    note,
    tags: Array.isArray(inputs.tags) ? inputs.tags : [],
    createdAt: row.created_at || null,
  };
}

// The notes matching a key or a word (case-insensitive, key / note /
// tags), newest first. An empty query matches everything — the
// caller limits how many it asks for.
export function matchNotes(notes, query) {
  const list = Array.isArray(notes) ? notes : [];
  const q = String(query || '').trim().toLowerCase();
  const matched = q === ''
    ? [...list]
    : list.filter((n) => {
        if (!n) return false;
        const hay = `${n.key || ''} ${n.note || ''} ${(Array.isArray(n.tags) ? n.tags : []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      });
  matched.sort((a, b) => {
    const ta = a && a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b && b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });
  return matched;
}

// The short-term context for one task: the task itself plus the
// tasks already running, as plain summaries. The Orchestrator reads
// this to know what the swarm is already doing.
export function taskContext({ task, prior } = {}) {
  const t = task && typeof task === 'object' ? task : {};
  const list = Array.isArray(prior) ? prior : [];
  return {
    task: {
      id: t.id || null,
      agent: t.agent_id || t.agentId || null,
      kind: t.kind || null,
      direction: t.direction || '',
      status: t.status || null,
    },
    prior: list
      .filter((p) => p && typeof p === 'object')
      .map((p) => ({
        id: p.id || null,
        agent: p.agent_id || p.agentId || null,
        kind: p.kind || null,
        status: p.status || null,
      })),
  };
}

const TABLE = 'ares_command_tasks';

// Save one note. Returns the saved note, or null when the write
// failed — the caller says so plainly instead of pretending it kept.
export async function saveMemoryNote(db, { agentId, key, note, tags } = {}) {
  if (!db || typeof db.from !== 'function') return null;
  if (!String(key || '').trim() || !String(note || '').trim()) return null;
  try {
    const record = noteRecord({ agentId, key, note, tags });
    const res = await db.from(TABLE).insert([{
      id: record.id,
      agent_id: record.agent_id,
      direction: record.direction,
      kind: record.kind,
      inputs: record.inputs,
      fleet: record.fleet,
      fleet_provisioned: record.fleet_provisioned,
      status: record.status,
      needs: null,
      result: record.result,
      created_by: 'owner',
    }]).select('*').single();
    if (res.error || !res.data) return null;
    return noteFromRow(res.data);
  } catch {
    return null;
  }
}

// Read back the newest notes, newest first, matching a query.
// Returns [] when the table cannot be read — never a guess.
export async function recallMemoryNotes(db, { query, limit } = {}) {
  if (!db || typeof db.from !== 'function') return [];
  const n = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.floor(Number(limit)) : 10;
  try {
    const res = await db.from(TABLE)
      .select('id,agent_id,direction,inputs,result,created_at')
      .eq('kind', MEMORY_KIND)
      .order('created_at', { ascending: false })
      .limit(n * 5);
    if (res.error || !Array.isArray(res.data)) return [];
    const notes = res.data.map(noteFromRow).filter(Boolean);
    return matchNotes(notes, query).slice(0, n);
  } catch {
    return [];
  }
}
