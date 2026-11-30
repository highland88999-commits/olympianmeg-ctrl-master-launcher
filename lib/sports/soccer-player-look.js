// lib/sports/soccer-player-look.js — procedural soccer-player look:
// fallback body + goalie kit.
//
// CGI, no model files. The Tripo GLB players (lib/sports/player-models.js)
// are single skinned meshes, so the procedural fallback (used when a GLB
// fails to load) gets the same treatment built in: kit torso, shorts,
// socks, head, and — for goalies — a distinct keeper kit. Same ~1.8 m
// height as the GLB players, so nothing about reach or pickup changes.
// Mirrors lib/sports/hockey-player-look.js (Soccer Round 2).
//
// Goalies wear a distinct kit (yellow) — in real soccer the keeper's
// colours must differ from both teams' outfield kits.

import * as THREE from 'three';

const SHORTS_COLOR = '#f8fafc'; // white shorts for outfield players
const SOCKS_COLOR = '#1e293b';
const SKIN_COLOR = '#d9a066';
const HAIR_COLOR = '#1f2937';
export const GOALIE_KIT_COLOR = '#facc15'; // keeper yellow

/**
 * Full procedural soccer player (GLB fallback): kit torso, shorts,
 * socks, head. Same ~1.8 m height as the GLB players.
 *
 * opts:
 *   fabric — a THREE texture for the kit (the seeded weave from
 *     jerseyMaps), so the flat solid reads as cloth under the lights.
 *   emissiveIntensity — 0..1: how much the kit glows in its own
 *     colour, so the team colour reads in the stadium light.
 *   number — shirt number, worn on the chest in white.
 */
export function makeProceduralSoccerPlayer(teamColor, isGoalie = false, opts = {}) {
  const g = new THREE.Group();
  const kitColor = isGoalie ? GOALIE_KIT_COLOR : teamColor;
  const kit = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.5 });
  if (opts.fabric) kit.map = opts.fabric;
  if (opts.emissiveIntensity > 0) {
    kit.emissive = new THREE.Color(kitColor);
    kit.emissiveIntensity = opts.emissiveIntensity;
  }
  // The page re-points the kit (colour/fabric/glow) when the picked
  // design changes; the shorts, socks and head are NOT the kit.
  g.userData.jerseyMat = kit;
  const shortsMat = new THREE.MeshStandardMaterial({ color: SHORTS_COLOR, roughness: 0.6 });
  const socksMat = new THREE.MeshStandardMaterial({ color: SOCKS_COLOR, roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: SKIN_COLOR, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: HAIR_COLOR, roughness: 0.7 });
  // Torso (kit)
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.34, 0.62, 4, 10),
    kit
  );
  torso.position.y = 1.05;
  g.add(torso);
  // Shirt number on the chest (white, on a small plane so it reads
  // at phone distance without a texture atlas). Browser only — node
  // tests run without a document and skip the number, not the player.
  if (Number.isFinite(opts.number) && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 128, 128);
    x.fillStyle = '#f8fafc';
    x.font = '800 84px sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(String(opts.number), 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const num = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    num.position.set(0, 1.08, 0.36);
    g.add(num);
  }
  // Head + hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skinMat);
  head.position.y = 1.68;
  g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 1.7;
  g.add(hair);
  // Arms (kit sleeves)
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.55, 8), kit);
    arm.position.set(sx * 0.44, 1.05, 0);
    arm.rotation.z = sx * 0.18;
    g.add(arm);
  }
  // Shorts
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.34, 10), shortsMat);
  shorts.position.y = 0.62;
  g.add(shorts);
  // Legs + socks + boots
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.42, 8), skinMat);
    leg.position.set(sx * 0.17, 0.32, 0);
    g.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.3), socksMat);
    boot.position.set(sx * 0.17, 0.05, 0.04);
    g.add(boot);
  }
  return g;
}
