// lib/blade-runner/interior-textures.js
// One load, mapped instances, sequential loading (entry/loading brief
// decisions 2+3; PLAN §17). The THREE.Texture creation lives in
// app/blade-runner/world3d.js (it owns THREE); this module owns the
// ORDER (one load at a time, so the phone never stalls on a burst)
// and the IDENTITY (one instance per catalog id, shared by every
// interior that maps it — the whole point of the shared kit: 451
// buildings, each texture sitting in memory once). Pure, node-safe,
// so the queue order and the cache identity are testable in node.

// --- sequential queue -------------------------------------------------------
// enqueue(key, load): runs `load` (a () => Promise) in strict FIFO order —
// each load starts only after the previous one settles. A failed load
// does not break the chain. Returns the load's own promise. `started`
// records keys in the order their loads STARTED (test/probe aid).
export function createTextureQueue() {
  let tail = Promise.resolve();
  const started = [];
  return {
    enqueue(key, load) {
      const run = tail.then(() => {
        started.push(key);
        return load();
      });
      tail = run.catch(() => {});
      return run;
    },
    startedOrder() {
      return [...started];
    },
  };
}

// --- one-load cache ---------------------------------------------------------
// One instance per catalog id. `get` returns the stored instance or
// null; `set` stores and returns it. The scene stores the THREE.Texture
// here the first time a catalog id is needed; every later mount — same
// interior re-entered, or another building mapping the same texture —
// gets the same instance back, never a second load.
export function createTextureCache() {
  const map = new Map();
  return {
    get(key) {
      return map.has(key) ? map.get(key) : null;
    },
    set(key, value) {
      map.set(key, value);
      return value;
    },
    has(key) {
      return map.has(key);
    },
    size() {
      return map.size;
    },
  };
}
