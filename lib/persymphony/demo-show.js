// Persymphony demo show — Merlin Dec 20 2026: "pick a video from
// YouTube to upload here to demonstrate what a show would look like."
// Lawful demo only: a Creative Commons concert video, embedded from
// YouTube (never downloaded or rehosted), credited, clearly labelled
// DEMO — not a live artist, not a real ticketed show.
//
// Video: "European Lute Orchestra" — 1st suite of the concert at
// Saint-Vénérand church, Laval, France, 27 Oct 2018 (Praetorius).
// Author Jean-Marie Poirier. Released under the YouTube Creative
// Commons option (CC BY 3.0 at release); licence + attribution
// verified on Wikimedia Commons File:European_Lute_Orchestra.webm
// (YouTubeReviewBot confirmed CC licence 14 Feb 2020), Dec 20 2026.
// YouTube oEmbed check was rate-limited (429) that day, so embed
// playback is proven by the phone verdict; the watch link is the
// fallback if embedding is ever switched off by the uploader.

export const DEMO_SHOW = {
  id: 'demo',
  demo: true,
  title: 'European Lute Orchestra — live in Laval',
  artist: 'European Lute Orchestra',
  director: 'Gian Luca Lastraioli',
  venue: 'Saint-Vénérand church, Laval, France · 27 Oct 2018',
  videoId: 'IJoyXcdJZbc',
  author: 'Jean-Marie Poirier',
  licence: 'Creative Commons Attribution (CC BY)',
  licenceUrl: 'https://creativecommons.org/licenses/by/3.0/',
  sourceUrl: 'https://www.youtube.com/watch?v=IJoyXcdJZbc',
  commonsUrl: 'https://commons.wikimedia.org/wiki/File:European_Lute_Orchestra.webm',
  priceCents: 0, // free demo ticket — artist picks prices for real shows
  label: 'DEMO SHOW — a recorded Creative Commons concert, not a live artist',
};

export function demoEmbedUrl({ autoplay = false } = {}) {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  });
  if (autoplay) params.set('autoplay', '1');
  return `https://www.youtube-nocookie.com/embed/${DEMO_SHOW.videoId}?${params}`;
}

export function demoTicket() {
  return {
    number: 'PS-DEMO-FREE',
    priceCents: 0,
    label: 'Free demo ticket',
    demo: true,
  };
}
