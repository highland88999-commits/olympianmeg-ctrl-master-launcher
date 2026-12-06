// lib/global-error-copy.js — the last-resort error page's words, by route.
// Pure (no DOM at import) so it is unit-testable.
//
// Dec 5 ~20:03 (Merlin, on the installed standalone /music app): when
// /music glitched, the fallback said "Something glitched in the hub"
// with a "Reload the hub" button — but the standalone Music build has
// no hub in it, so that message sends the user somewhere that does not
// exist in that build. The fallback must name the place the user is
// actually in: on /music it talks about Music and reloads Music;
// everywhere else it keeps the hub wording.
export function getGlobalErrorCopy(pathname) {
  const path = String(pathname || '');
  if (path === '/music' || path.startsWith('/music/')) {
    return {
      title: 'Something glitched in Music',
      body: 'Music hit an unexpected error. The details were sent to the crew automatically — tap below to reload Music and jump back in.',
      button: 'Reload Music',
    };
  }
  return {
    title: 'Something glitched in the hub',
    body: 'The 3D scene hit an unexpected error. The details were sent to the crew automatically — tap below to reload and jump back in.',
    button: 'Reload the hub',
  };
}
