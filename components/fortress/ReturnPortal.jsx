// components/fortress/ReturnPortal.jsx — the way back to the Fortress
// (Merlin, Dec 2, 2026): every world reached through a Fortress
// mountain-face portal carries a visible, labeled return portal —
// the Fortress's own portal language (cyan ring + glow disc + gold
// foot ring + FORTRESS name plate), standing in the world where the
// walker arrives, walked through to travel back.
//
// Builder pattern (PlutoWorld / WinterPortals): buildFortressReturnPortal
// (THREE, scene, { x, z, y = 0, yaw }) adds the portal and returns
// { group, x, z, r, dispose } — r is the walk-through trigger radius
// (lib/fortress/return-portal.js). The page checks
// isWithinReturnPortal(walker.x, walker.z, portal) in its animate
// loop and navigates to /fortress-of-solitude. The face and the name
// plate reuse the winter portals' makers (one implementation).

import {
  RETURN_PORTAL_ARCH_R_M,
  RETURN_PORTAL_DISC_R_M,
  RETURN_PORTAL_GROUND_RING_R_M,
  RETURN_PORTAL_TRIGGER_R_M,
  RETURN_PORTAL_HUE,
  RETURN_PORTAL_LABEL,
} from '@/lib/fortress/return-portal';
import { makeCgiFaceTexture, makeLabelTexture } from '@/components/fortress/WinterPortals';

/** Gold trim / foot-ring, the sanctuary gold (warm, reads on ice/snow). */
const PORTAL_GOLD = 0xffd76a;
/** Label plate: width in world units, height follows the canvas ratio. */
const LABEL_W_M = 5.2;
const LABEL_H_M = 0.85;
/** Label centre height above the ground. */
const LABEL_Y_M = RETURN_PORTAL_ARCH_R_M * 2 + 0.9;

export function buildFortressReturnPortal(R, scene, { x, z, y = 0, yaw = 0 }) {
  const group = new R.Group();
  const disposables = [];
  const trackDisposable = (d) => { disposables.push(d); return d; };

  group.position.set(x, y, z);
  group.rotation.y = yaw;
  group.userData.fortressReturnPortal = true;
  scene.add(group);

  // Texture wraps (Merlin Dec 23): arch, trim, core and foot-ring
  // wear catalog wraps mirrored in every edge, tinted portal cyan /
  // sanctuary gold — no bare flat colours on the way home either.
  const loadWrap = (file, rx = 1, ry = 1) => {
    const tex = new R.TextureLoader().load(file);
    tex.wrapS = R.MirroredRepeatWrapping;
    tex.wrapT = R.MirroredRepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.colorSpace = R.SRGBColorSpace;
    return trackDisposable(tex);
  };
  const goldTex = loadWrap('/textures/gold/gold-scratched.jpg', 6, 1);
  const goldMat = trackDisposable(new R.MeshStandardMaterial({
    map: goldTex, emissiveMap: goldTex,
    color: PORTAL_GOLD, emissive: PORTAL_GOLD, emissiveIntensity: 0.6,
    roughness: 0.4, metalness: 0.2,
  }));

  // The arch: Fortress cyan, glowing — the same door as the mountain
  // portal, seen from the other side.
  const archTex = loadWrap('/textures/blade-runner/kit/kit-portal-glow-face.jpg', 8, 1);
  const archMat = trackDisposable(new R.MeshStandardMaterial({
    map: archTex, emissiveMap: archTex,
    color: RETURN_PORTAL_HUE, emissive: RETURN_PORTAL_HUE, emissiveIntensity: 0.9,
    roughness: 0.4, metalness: 0.1,
  }));
  const arch = new R.Mesh(new R.TorusGeometry(RETURN_PORTAL_ARCH_R_M, 0.22, 8, 40), archMat);
  arch.position.set(0, RETURN_PORTAL_ARCH_R_M, 0);
  group.add(arch);
  disposables.push(arch.geometry);

  const trim = new R.Mesh(new R.TorusGeometry(RETURN_PORTAL_ARCH_R_M + 0.28, 0.06, 6, 40), goldMat);
  trim.position.set(0, RETURN_PORTAL_ARCH_R_M, 0);
  group.add(trim);
  disposables.push(trim.geometry);

  // The face: the procedural CGI face in Fortress cyan — a lit doorway.
  const faceTex = trackDisposable(makeCgiFaceTexture(R, RETURN_PORTAL_HUE));
  faceTex.wrapS = R.MirroredRepeatWrapping;
  faceTex.wrapT = R.MirroredRepeatWrapping;
  const faceMat = trackDisposable(new R.MeshBasicMaterial({
    map: faceTex,
    transparent: true, side: R.DoubleSide, fog: false,
  }));
  const face = new R.Mesh(new R.CircleGeometry(RETURN_PORTAL_DISC_R_M, 32), faceMat);
  face.position.set(0, RETURN_PORTAL_ARCH_R_M, 0);
  group.add(face);
  disposables.push(face.geometry);

  // A brighter core: the face reads lit from its middle, not flat.
  const coreMat = trackDisposable(new R.MeshBasicMaterial({
    map: loadWrap('/textures/blade-runner/kit/kit-portal-glow-face.jpg', 2, 2),
    color: RETURN_PORTAL_HUE, transparent: true, opacity: 0.35, side: R.DoubleSide,
    blending: R.AdditiveBlending, depthWrite: false, fog: false,
  }));
  const core = new R.Mesh(new R.CircleGeometry(RETURN_PORTAL_DISC_R_M * 0.6, 24), coreMat);
  core.position.set(0, RETURN_PORTAL_ARCH_R_M, 0);
  group.add(core);
  disposables.push(core.geometry);

  // The foot-ring: a flat gold ring on the ground marking where the gate stands.
  const footMat = trackDisposable(new R.MeshBasicMaterial({
    map: loadWrap('/textures/gold/gold-scratched.jpg', 10, 1),
    color: PORTAL_GOLD, transparent: true, opacity: 0.7,
    side: R.DoubleSide, depthWrite: false, fog: false,
  }));
  const foot = new R.Mesh(
    new R.RingGeometry(RETURN_PORTAL_GROUND_RING_R_M - 0.25, RETURN_PORTAL_GROUND_RING_R_M, 40),
    footMat,
  );
  foot.rotation.x = -Math.PI / 2;
  foot.position.set(0, 0.15, 0);
  group.add(foot);
  disposables.push(foot.geometry);

  // The name plate above the arch.
  const labelTex = trackDisposable(makeLabelTexture(R, RETURN_PORTAL_LABEL, RETURN_PORTAL_HUE));
  labelTex.wrapS = R.MirroredRepeatWrapping;
  labelTex.wrapT = R.MirroredRepeatWrapping;
  const labelMat = trackDisposable(new R.MeshBasicMaterial({
    map: labelTex,
    transparent: true, side: R.DoubleSide, fog: false,
  }));
  const label = new R.Mesh(new R.PlaneGeometry(LABEL_W_M, LABEL_H_M), labelMat);
  label.position.set(0, LABEL_Y_M, 0);
  group.add(label);
  disposables.push(label.geometry);

  return {
    group,
    x,
    z,
    yaw,
    r: RETURN_PORTAL_TRIGGER_R_M,
    dispose() {
      scene.remove(group);
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
    },
  };
}
