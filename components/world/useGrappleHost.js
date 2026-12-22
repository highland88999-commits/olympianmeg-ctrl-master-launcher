'use client';
// components/world/useGrappleHost.js — React door to the grapple
// host binder (lib/world/grapple-host.js). For React/R3F hosts:
// call inside the component that owns the walker (inside <Canvas>
// for R3F, so scene/camera come from useThree), then step it in
// the frame loop after the host's own movement:
//
//   const grapple = useGrappleHost({ world, THREE, scene, camera,
//     getWalker, setWalker, groundYAt, canUse, onNotice });
//   useFrame((_, dt) => { ...move...; grapple.current?.step(dt); });
//
// Options are read through a ref, so fresh closures (canUse
// reading live state) never re-bind the bridge listeners. The
// host is created once on mount and disposed on unmount; pass
// enabled:false to leave a mount dormant (e.g. a plot preview
// with no ControlsCore orb of its own).
import { useEffect, useRef } from 'react';
import { createGrappleHost } from '@/lib/world/grapple-host';

export function useGrappleHost(options) {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const hostRef = useRef(null);

  useEffect(() => {
    const first = optionsRef.current || {};
    if (first.enabled === false) return undefined;
    // Live-reading proxy: every callback the binder holds reads
    // the latest options, so canUse/getWalker never go stale.
    const live = (key, fallback) => (...args) => {
      const fn = optionsRef.current && optionsRef.current[key];
      return typeof fn === 'function' ? fn(...args) : fallback;
    };
    const host = createGrappleHost({
      world: first.world,
      THREE: first.THREE,
      scene: first.scene,
      camera: first.camera,
      domElement: first.domElement,
      ropeParent: first.ropeParent,
      transformPoint: first.transformPoint,
      eyeHeight: first.eyeHeight,
      unitScale: first.unitScale,
      getWalker: live('getWalker', { x: 0, y: 0, z: 0 }),
      setWalker: live('setWalker', undefined),
      groundYAt: live('groundYAt', 0),
      canUse: live('canUse', true),
      onNotice: live('onNotice', undefined),
      collide: first.collide ? live('collide', null) : null,
      pickTarget: first.pickTarget ? live('pickTarget', { point: null }) : undefined,
    });
    hostRef.current = host;
    return () => {
      host.dispose();
      if (hostRef.current === host) hostRef.current = null;
    };
    // Bind once: world/scene identity is the mount's identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return hostRef;
}

export default useGrappleHost;
