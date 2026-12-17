// lib/console/wraps.js — console graphic wrap registry (console-graphics
// package, ~/workspace/your_files/console-graphics/). Art lands at
// public/textures/console/<id>.jpg on return; until then the page's
// gradient scrim alone renders the surface. Mirrored wrap, no magenta.
export const CONSOLE_WRAPS = [
  { id: 'sealed-backdrop', surface: 'sealed / PIN screen background', path: '/textures/console/sealed-backdrop.jpg' },
  { id: 'seal-panel', surface: 'sealed / PIN panel', path: '/textures/console/seal-panel.jpg' },
  { id: 'console-backdrop', surface: 'open console background', path: '/textures/console/console-backdrop.jpg' },
  { id: 'header-panel', surface: 'header section', path: '/textures/console/header-panel.jpg' },
  { id: 'inbox-panel', surface: 'inbox thread list section', path: '/textures/console/inbox-panel.jpg' },
  { id: 'thread-panel', surface: 'open thread section', path: '/textures/console/thread-panel.jpg' },
  { id: 'approvals-panel', surface: 'approvals queue section', path: '/textures/console/approvals-panel.jpg' },
  { id: 'letter-wrap', surface: 'CONSOLE title letters (one matching wrap)', path: '/textures/console/letter-wrap.jpg' },
];
export function consoleWrap(id, alpha = 0.82) {
  const w = CONSOLE_WRAPS.find((x) => x.id === id);
  if (!w) return {};
  return {
    backgroundImage: `linear-gradient(rgba(5,5,12,${alpha}), rgba(5,5,12,${alpha})), url(${w.path})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
