// lib/northern-lights/video.js — the Northern Lights film (Merlin,
// Dec 25 2026: "Place the northern lights with a video of the
// northern lights - create one, make it 5 minutes long?").
//
// A five-minute aurora film replaces the procedural ribbons as the
// sky of the lookout: three curtains with ray structure, slow
// colour drift green to teal to violet, substorm bursts about once
// a minute, twinkling stars, moon, snow hills and pine silhouettes.
// Rendered procedurally for Olympus (render_aurora.py in the round
// scripts), 1280x720, exactly 300 seconds, looped in-world. The
// ribbons stay as the honest fallback until the film is playing —
// a slow or failed video load never leaves a blank sky.

export const NORTHERN_LIGHTS_VIDEO = {
  src: '/videos/northern-lights/aurora-5min.mp4',
  durationS: 300,
  width: 1280,
  height: 720,
};
