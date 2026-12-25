// lib/venus-wifi/device-scan.js
// Auto-scan of what the device itself will share with a web page
// (Merlin, Dec 24 2026: "auto scans available wifi scans in device
// being used", plain English).
//
// Honest limit, stated on the page in plain words: phones and
// browsers do not give web pages the names of nearby Wi-Fi networks.
// No web page can list them. What the device DOES share, and what
// this reads automatically, is:
//   * whether the device is online right now
//   * the kind of connection, when the device says (Wi-Fi, mobile
//     data, wired) — some phones keep this to themselves
//   * a rough speed and delay estimate, when the device offers one
//   * whether data saver is on
// The mapped free Wi-Fi around the user comes from the shared map
// and the downloaded list, refreshed by the same auto-scan.
//
// Pure functions, no I/O — safe in the browser and in tests.

export const AUTO_SCAN_MS = 20000; // re-check on its own every 20 seconds

const KIND_WORDS = {
  wifi: 'Wi-Fi',
  cellular: 'mobile data',
  ethernet: 'a wired connection',
  wimax: 'WiMAX',
  bluetooth: 'Bluetooth',
  none: 'no connection',
  unknown: 'a connection this device does not name',
  other: 'a connection this device does not name',
};

/** Plain words for a connection kind the device reports. */
export function connectionKindWords(type) {
  return KIND_WORDS[String(type || '').toLowerCase()] || null;
}

/** Plain words for a rough speed estimate, in megabits a second. */
export function speedWords(downlinkMbps) {
  const v = Number(downlinkMbps);
  if (!Number.isFinite(v) || v <= 0) return null;
  if (v < 0.5) return 'very slow right now';
  if (v < 2) return 'slow right now';
  if (v < 10) return 'steady right now';
  if (v < 50) return 'fast right now';
  return 'very fast right now';
}

/** Plain words for a delay estimate, in milliseconds. */
export function delayWords(rttMs) {
  const v = Number(rttMs);
  if (!Number.isFinite(v) || v <= 0) return null;
  if (v < 80) return 'answers quickly';
  if (v < 250) return 'answers at a normal pace';
  if (v < 600) return 'answers slowly';
  return 'answers very slowly';
}

/**
 * Read everything the device will share about its connection.
 * Pass the browser's navigator object (or a stand-in in tests).
 * Returns plain-English lines ready to show, plus the raw facts.
 */
export function readDeviceConnection(nav) {
  const n = nav || {};
  const online = n.onLine !== false;
  const conn = n.connection || n.mozConnection || n.webkitConnection || null;
  const kind = conn ? connectionKindWords(conn.type) : null;
  const speed = conn ? speedWords(conn.downlink) : null;
  const delay = conn ? delayWords(conn.rtt) : null;
  const dataSaver = !!(conn && conn.saveData);
  const effective = conn && conn.effectiveType ? String(conn.effectiveType) : null;

  const lines = [];
  if (!online) {
    lines.push('This device is offline right now.');
    lines.push('The downloaded Wi-Fi list below still works with no connection.');
  } else if (kind && kind !== KIND_WORDS.unknown && kind !== KIND_WORDS.none) {
    lines.push('This device is online through ' + kind + '.');
  } else {
    lines.push('This device is online. It does not tell web pages whether that is Wi-Fi or mobile data.');
  }
  if (online && speed) lines.push('The connection feels ' + speed + (delay ? ' and ' + delay + '.' : '.'));
  else if (online && delay) lines.push('The connection ' + delay + '.');
  if (dataSaver) lines.push('Data saver is on, so downloads may wait.');
  lines.push('Phones do not share the names of nearby Wi-Fi networks with web pages, so no page can list them. Below is the free Wi-Fi people have mapped around you.');

  return {
    online,
    kind,
    kindRaw: conn && conn.type ? String(conn.type) : null,
    speed,
    delay,
    dataSaver,
    effective,
    canNameNetworks: false,
    lines,
  };
}
