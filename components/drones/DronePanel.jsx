// components/drones/DronePanel.jsx — the streaming-drone service panel
// (Merlin, Dec 6, 2026).
//
// DOM overlay (the hub tap-overlay idiom): tap a drone in 3D and this
// panel opens over the hub. Pick a service (Twitch / TikTok / Facebook)
// and a mode — all four drones to that service (the natural default),
// or just this drone — and the link is recorded device-local
// (lib/drones/stream-links.js). The angle picker switches the live feed
// angle; the director auto-switches unless the user locks an angle.
//
// HONEST COPY: a link records intent only. The panel NEVER shows a fake
// LIVE badge — a linked drone reads "Linked — feed ready for the bridge",
// and the panel says plainly that the live stream needs the bridge
// program (a separate build, not built yet). No stream starts here.
//
// Controls are plain circle orbs (the Circle Orb Controls Law).

import { useState } from 'react';
import { DRONE_ANGLES, DRONE_ANGLE_LABELS } from '../../lib/drones/drone-agent';
import {
  STREAM_SERVICES,
  attachService,
  detachDrone,
  loadDroneLinks,
  saveDroneLinks,
  serviceForDrone,
  linkedDroneCount,
} from '../../lib/drones/stream-links';

const ORB = 'w-12 h-12 rounded-full border flex items-center justify-center text-xs font-semibold transition-all active:scale-95';
const ORB_OFF = 'bg-zinc-900/80 border-zinc-600 text-zinc-300 hover:border-amber-400/60';
const ORB_ON = 'bg-amber-400/20 border-amber-400 text-amber-200';

export default function DronePanel({ droneId, feed, onFeedChange, onLockChange, onClose }) {
  const [links, setLinks] = useState(() => loadDroneLinks());
  const [mode, setMode] = useState('all-four');
  const linkedService = serviceForDrone(links, droneId);
  const linkedCount = linkedDroneCount(links);

  const handleAttach = (service) => {
    setLinks((prev) => {
      const next = attachService(prev, { service, mode, droneId });
      saveDroneLinks(undefined, next);
      return next;
    });
  };

  const handleDetach = () => {
    setLinks((prev) => {
      const next = detachDrone(prev, droneId);
      saveDroneLinks(undefined, next);
      return next;
    });
  };

  const handleAngle = (angle) => {
    if (onLockChange) onLockChange(angle);
    if (onFeedChange) onFeedChange(angle);
  };

  const handleDirector = () => {
    if (onLockChange) onLockChange(null);
  };

  const activeAngle = feed ? feed.activeAngle : 'wide';
  const lockedAngle = feed ? feed.lockedAngle : null;

  return (
    <div className="absolute inset-0 flex items-end justify-center pointer-events-none" role="dialog" aria-label="Streaming drone panel">
      <div className="pointer-events-auto w-full max-w-md mx-3 mb-6 rounded-3xl bg-zinc-950/90 border border-amber-400/40 p-5 text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-bold tracking-wide text-amber-200">STREAMING DRONE</h2>
          <button
            type="button"
            aria-label="Close drone panel"
            onClick={onClose}
            className="w-10 h-10 rounded-full border border-zinc-600 bg-zinc-900/80 text-zinc-300 text-lg leading-none flex items-center justify-center active:scale-95"
          >
            &times;
          </button>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed mb-4">
          Link a service and this drone&apos;s angle feeds it. Linking only records where the
          feed goes — the live stream itself needs the bridge program, which is not built yet.
        </p>

        <div className="text-[11px] tracking-[0.2em] text-zinc-500 mb-2">SERVICE</div>
        <div className="flex gap-3 mb-1">
          {STREAM_SERVICES.map((service) => (
            <button
              key={service.id}
              type="button"
              onClick={() => handleAttach(service.id)}
              className={`${ORB} ${linkedService === service.id ? ORB_ON : ORB_OFF}`}
              aria-pressed={linkedService === service.id}
            >
              {service.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-zinc-400 mb-4">
          {linkedService
            ? `Linked — feed ready for the bridge. ${linkedCount} of 4 drones linked.`
            : 'No service linked to this drone yet.'}
        </p>

        <div className="text-[11px] tracking-[0.2em] text-zinc-500 mb-2">LINK MODE</div>
        <div className="flex gap-3 mb-4">
          <button
            type="button"
            onClick={() => setMode('all-four')}
            className={`${ORB} !w-auto !px-4 ${mode === 'all-four' ? ORB_ON : ORB_OFF}`}
            aria-pressed={mode === 'all-four'}
          >
            All four
          </button>
          <button
            type="button"
            onClick={() => setMode('per-drone')}
            className={`${ORB} !w-auto !px-4 ${mode === 'per-drone' ? ORB_ON : ORB_OFF}`}
            aria-pressed={mode === 'per-drone'}
          >
            This drone only
          </button>
        </div>
        <p className="text-xs text-zinc-400 mb-4">
          {mode === 'all-four'
            ? 'All four drones register to the chosen service — one service gets all four angles, the director cuts between them.'
            : 'Only this drone attaches — up to 4 services, one per drone.'}
        </p>

        <div className="text-[11px] tracking-[0.2em] text-zinc-500 mb-2">LIVE FEED ANGLE</div>
        <div className="flex gap-3 mb-1">
          {DRONE_ANGLES.map((angle) => (
            <button
              key={angle}
              type="button"
              onClick={() => handleAngle(angle)}
              className={`${ORB} ${activeAngle === angle && lockedAngle === angle ? ORB_ON : ORB_OFF}`}
              aria-pressed={activeAngle === angle && lockedAngle === angle}
            >
              {DRONE_ANGLE_LABELS[angle]}
            </button>
          ))}
        </div>
        <p className="text-xs text-zinc-400 mb-4">
          {lockedAngle
            ? `Locked on ${DRONE_ANGLE_LABELS[lockedAngle]} — the director holds this angle until you let go.`
            : `Director is cutting — live angle now ${DRONE_ANGLE_LABELS[activeAngle]}. Tap an angle to lock it.`}
        </p>
        <div className="flex gap-3">
          {lockedAngle && (
            <button
              type="button"
              onClick={handleDirector}
              className={`${ORB} !w-auto !px-4 ${ORB_OFF}`}
            >
              Let the director cut
            </button>
          )}
          {linkedService && (
            <button
              type="button"
              onClick={handleDetach}
              className={`${ORB} !w-auto !px-4 ${ORB_OFF}`}
            >
              Unlink this drone
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
