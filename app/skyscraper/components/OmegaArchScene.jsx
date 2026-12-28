"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { guardCanvasContext } from '../../../lib/scene-context-guard.js';
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {
  OMEGA_DESTINATION,
  OMEGA_FLOOR_VIDEO,
  OMEGA_GROUND_WRAP,
  OMEGA_LANDING_IMAGE,
  OMEGA_VORTEX_VIDEO,
  OMEGA_WRAP_VIDEO,
  nextOmegaState,
  omegaSkyVideoForHour,
} from "../../../lib/omega-arch.js";

// OmegaArchScene — the Skyscraper's Omega portal, re-pulled Dec 28, 2026
// from highland88999-commits/OMEGA ("3Space – The OMEGA Arch"). Repo
// flow: LANDING (mirrored landing graphic, glitch ticker) --tap-->
// OUTSIDE (media unlocks, camera orbits, TAP TO APPROACH) --tap-->
// ENTERING (zoom to the ground-level inside camera, vortex fades in)
// --> INSIDE (orbit controls; tap the vortex to pass through to the
// Portals hall, OMEGA_DESTINATION — the repo itself ends inside the
// Arch and carries no external destination). The repo's ground/floor
// wrap skins both the platform under the Arch and the floor plane.
// Stripped, never imported: the repo's brain-uplink workflow and any
// telemetry/analytics/keys (current index.html has none; the earlier
// foreign phone-home ping stays out). All linked graphics are the
// self-hosted copies in public/media/skyscraper/.

export default function OmegaArchScene() {
  const containerRef = useRef(null);
  const [appState, setAppState] = useState("LANDING");
  const appStateRef = useRef("LANDING");
  const unlockMediaRef = useRef(() => {});

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    // ────────────────────────────────────────────────
    // Scene Setup
    // ────────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x010103, 0.0015);

    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.001, 4000);
    camera.position.set(0, 80, 450);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    // Context-loss guard (fleet rollout 2026-10-15): transient losses heal
    // in place; a loss that stays gone surfaces the FEED LOST fallback,
    // and loop() below freezes while the context is lost.
    const contextGuard = guardCanvasContext(renderer.domElement, { label: 'OMEGA ARCH' });

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      1.5,
      0.4,
      0.1
    );
    composer.addPass(bloomPass);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.target.set(0, 40, 0);
    controls.maxPolarAngle = Math.PI / 2 + 0.05;
    controls.minDistance = 1;
    controls.maxDistance = 500;

    // ────────────────────────────────────────────────
    // Dynamic Video Textures Pipeline
    // ────────────────────────────────────────────────
    const skyVideoUrl = omegaSkyVideoForHour(new Date().getHours());

    const createVideo = (url) => {
      const v = document.createElement("video");
      v.src = url;
      v.muted = true;
      v.playsInline = true;
      v.loop = true;
      v.crossOrigin = "anonymous";
      v.setAttribute("webkit-playsinline", "webkit-playsinline");
      v.setAttribute("playsinline", "playsinline");
      v.setAttribute("loop", "true");
      return v;
    };

    const skyVid = createVideo(skyVideoUrl);
    const vortexVid = createVideo(OMEGA_VORTEX_VIDEO); // Vortex Portal Core
    const archVid = createVideo(OMEGA_WRAP_VIDEO);   // Omega Arch Architecture
    const floorVid = createVideo(OMEGA_FLOOR_VIDEO); // repo ground/floor wrap

    const mediaPool = [skyVid, vortexVid, archVid, floorVid];
    unlockMediaRef.current = () => {
      mediaPool.forEach((vid) => vid.play().catch(() => {}));
    };

    const skyTex = new THREE.VideoTexture(skyVid);
    skyTex.colorSpace = THREE.SRGBColorSpace;

    const vortexTex = new THREE.VideoTexture(vortexVid);
    vortexTex.colorSpace = THREE.SRGBColorSpace;
    // Repo: clamp-to-edge on the vortex disc (no offset flow — the
    // video itself turns).
    vortexTex.wrapS = THREE.ClampToEdgeWrapping;
    vortexTex.wrapT = THREE.ClampToEdgeWrapping;

    const archTex = new THREE.VideoTexture(archVid);
    archTex.colorSpace = THREE.SRGBColorSpace;
    archTex.wrapS = THREE.RepeatWrapping;
    archTex.wrapT = THREE.RepeatWrapping;
    archTex.repeat.set(4, 1);

    const floorTex = new THREE.VideoTexture(floorVid);
    floorTex.colorSpace = THREE.SRGBColorSpace;
    floorTex.wrapS = THREE.MirroredRepeatWrapping;
    floorTex.wrapT = THREE.MirroredRepeatWrapping;
    floorTex.repeat.set(OMEGA_GROUND_WRAP.floorRepeat, OMEGA_GROUND_WRAP.floorRepeat);
    // Same repo ground wrap, denser repeat, for the portal platform.
    const platformTex = new THREE.VideoTexture(floorVid);
    platformTex.colorSpace = THREE.SRGBColorSpace;
    platformTex.wrapS = THREE.MirroredRepeatWrapping;
    platformTex.wrapT = THREE.MirroredRepeatWrapping;
    platformTex.repeat.set(OMEGA_GROUND_WRAP.platformRepeat, OMEGA_GROUND_WRAP.platformRepeat);

    // ────────────────────────────────────────────────
    // Environment Mesh
    // ────────────────────────────────────────────────
    scene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(2000, 64, 32),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false })
      )
    );

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(OMEGA_GROUND_WRAP.floorSize, OMEGA_GROUND_WRAP.floorSize),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        emissive: 0xffffff,
        emissiveMap: floorTex,
        emissiveIntensity: OMEGA_GROUND_WRAP.emissiveIntensity,
        roughness: OMEGA_GROUND_WRAP.roughness
      })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // The portal platform: a ground disc under the Arch wearing the
    // same repo ground wrap as the floor program, mirrored on every
    // edge, so the feet stand on the wrap instead of bare plane.
    const platform = new THREE.Mesh(
      new THREE.CircleGeometry(OMEGA_GROUND_WRAP.platformRadius, 72),
      new THREE.MeshStandardMaterial({
        map: platformTex,
        emissive: 0xffffff,
        emissiveMap: platformTex,
        emissiveIntensity: OMEGA_GROUND_WRAP.emissiveIntensity,
        roughness: OMEGA_GROUND_WRAP.roughness
      })
    );
    platform.rotation.x = -Math.PI / 2;
    platform.position.y = 0.5;
    scene.add(platform);

    // ────────────────────────────────────────────────
    // The Giant OMEGA Arch (Ω)
    // ────────────────────────────────────────────────
    const omegaGroup = new THREE.Group();

    const archRadius = 80;
    const archTube = 15;
    const archMat = new THREE.MeshStandardMaterial({
      map: archTex,
      emissiveMap: archTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.6, // repo value
      roughness: 0.2,
      metalness: 0.8
    });

    // Torus spanning 288 degrees to create the Omega horseshoe gap
    const archGeo = new THREE.TorusGeometry(archRadius, archTube, 64, 128, Math.PI * 1.6);
    const archMesh = new THREE.Mesh(archGeo, archMat);
    archMesh.rotation.z = -Math.PI * 0.3;
    omegaGroup.add(archMesh);

    const offsetY = archRadius * Math.sin(-Math.PI * 0.3);
    const offsetX = archRadius * Math.cos(-Math.PI * 0.3);

    // Baseline feet
    const footGeo = new THREE.CylinderGeometry(archTube, archTube, 40, 64);
    
    const rightFoot = new THREE.Mesh(footGeo, archMat);
    rightFoot.rotation.z = Math.PI / 2;
    rightFoot.position.set(offsetX + 20, offsetY, 0);
    omegaGroup.add(rightFoot);

    const leftFoot = new THREE.Mesh(footGeo, archMat);
    leftFoot.rotation.z = Math.PI / 2;
    leftFoot.position.set(-offsetX - 20, offsetY, 0);
    omegaGroup.add(leftFoot);

    omegaGroup.position.y = Math.abs(offsetY) + archTube;

    // The Vortex Portal (Inside the Arch)
    const portalMat = new THREE.MeshBasicMaterial({
      map: vortexTex,
      transparent: true,
      opacity: 0,
      color: 0xffffff,
      side: THREE.DoubleSide
    });
    const portalMesh = new THREE.Mesh(new THREE.CircleGeometry(archRadius - archTube - 5, 64), portalMat);
    portalMesh.position.set(0, omegaGroup.position.y, 0);
    scene.add(portalMesh);
    scene.add(omegaGroup);

    // ────────────────────────────────────────────────
    // Lighting
    // ────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.2)); // repo value

    const archGlowLight = new THREE.PointLight(0x00ffff, 150, 400);
    archGlowLight.position.set(0, omegaGroup.position.y, 20);
    scene.add(archGlowLight);

    const rimLight = new THREE.DirectionalLight(0xaa00ff, 2.0);
    rimLight.position.set(-100, 200, -100);
    scene.add(rimLight);

    // ────────────────────────────────────────────────
    // Raycasting & Interaction
    // ────────────────────────────────────────────────
    let engineState = "ORBITING";
    let orbitAngle = 0;
    let portalOpacity = 0;
    const insideCameraPos = new THREE.Vector3(0, 0.001, 120);
    const archCenter = new THREE.Vector3(0, omegaGroup.position.y, 0);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerDown = (event) => {
      if (engineState !== "INSIDE") return;
      const rect = container.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);

      if (raycaster.intersectObject(portalMesh).length > 0 || raycaster.intersectObjects(omegaGroup.children).length > 0) {
        // Pass through: the repo ends inside the Arch; in Olympus the
        // vortex continues to the Portals 3D hall (OMEGA_DESTINATION),
        // the same destination as the hub Omega portal.
        window.location.assign(OMEGA_DESTINATION);
      }
    };
    container.addEventListener("pointerdown", onPointerDown);

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
        composer.setSize(width, height);
      }
    });
    resizeObserver.observe(container);

    // ────────────────────────────────────────────────
    // Render Loop
    // ────────────────────────────────────────────────
    const clock = new THREE.Clock();
    let reqId;

    const loop = () => {
      reqId = requestAnimationFrame(loop);
      if (contextGuard.isLost()) return; // frozen while the context is gone
      const t = clock.getElapsedTime();

      // Arch breathing animation
      omegaGroup.position.y = Math.abs(offsetY) + archTube + Math.sin(t * 1.5) * 2;
      portalMesh.position.y = omegaGroup.position.y;
      archGlowLight.intensity = 150 + Math.sin(t * 3.0) * 50;

      // Repo tap 2 (OUTSIDE -> ENTERING) starts the zoom; tap 1 only
      // unlocks media and leaves the camera orbiting outside.
      if (appStateRef.current === "ENTERING" && engineState === "ORBITING") {
        engineState = "ZOOMING";
      }

      if (engineState === "ORBITING") {
        orbitAngle += 0.0015;
        camera.position.set(
          Math.sin(orbitAngle) * 350,
          80 + Math.sin(t * 0.5) * 20,
          Math.cos(orbitAngle) * 350
        );
        camera.lookAt(archCenter);
      } else if (engineState === "ZOOMING") {
        camera.position.lerp(insideCameraPos, 0.025);
        camera.lookAt(archCenter);
        if (camera.position.distanceTo(insideCameraPos) < 2.0) {
          engineState = "INSIDE";
          appStateRef.current = "INSIDE";
          setAppState("INSIDE");
          controls.enabled = true;
          controls.target.copy(archCenter);
        }
      } else if (engineState === "INSIDE") {
        controls.update();
        if (portalOpacity < 1.0) {
          portalOpacity += 0.01; // repo fade step
          portalMat.opacity = Math.min(portalOpacity, 1.0);
        }
      }

      composer.render();
    };
    loop();

    return () => {
      contextGuard.dispose();
      cancelAnimationFrame(reqId);
      resizeObserver.disconnect();
      container.removeEventListener("pointerdown", onPointerDown);

      // Deep GPU Resource Cleanup
      mediaPool.forEach((vid) => {
        vid.pause();
        vid.removeAttribute("src");
        vid.load();
      });

      scene.traverse((obj) => {
        if (!obj.isMesh) return;
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            if (m.emissiveMap) m.emissiveMap.dispose();
            m.dispose();
          });
        }
      });

      renderer.dispose();
      composer.dispose();
      if (container) container.innerHTML = "";
    };
  }, []); // mount once — taps drive appStateRef, never rebuild the scene

  // Telemetry uplink stays REMOVED: an earlier version of the original
  // phoned home to a foreign project on every mount. Nothing here
  // phones home; no foreign keys are wired anywhere.

  const handleMasterClick = () => {
    // Repo handleMasterClick: tap 1 LANDING -> OUTSIDE (unlock media,
    // landing fades, hint shows, camera keeps orbiting); tap 2
    // OUTSIDE -> ENTERING (the zoom). Inside, taps are the vortex
    // pass-through (raycast above), not this handler.
    if (appStateRef.current === "LANDING") {
      unlockMediaRef.current();
    }
    if (appStateRef.current === "LANDING" || appStateRef.current === "OUTSIDE") {
      const next = nextOmegaState(appStateRef.current);
      appStateRef.current = next;
      setAppState(next);
    }
  };

  const hint =
    appState === "OUTSIDE"
      ? "TAP TO APPROACH"
      : appState === "INSIDE"
        ? "TAP THE VORTEX TO PASS THROUGH"
        : "";

  return (
    <div
      style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", backgroundColor: "#010103", cursor: "pointer", fontFamily: "monospace" }}
      onClick={handleMasterClick}
    >
      <style>{`
        @keyframes omegaTicker { 0%,100% { opacity: 0.35; } 50% { opacity: 1; } }
        @keyframes omegaGlitch { 0% { text-shadow: 1px 0 #ff00ff, -1px 0 #00ffff; } 20% { text-shadow: -2px 0 #ff00ff, 2px 0 #00ffff; } 40% { text-shadow: 1px 0 #00ffff, -1px 0 #ff00ff; } 100% { text-shadow: 1px 0 #ff00ff, -1px 0 #00ffff; } }
        @keyframes omegaSlowPan { 0% { background-position: 25% 50%; } 100% { background-position: 75% 50%; } }
        @keyframes omegaFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
      `}</style>
      <div ref={containerRef} style={{ position: "absolute", inset: 0, outline: "none", display: "block" }} />

      {/* Landing overlay — repo graphics: the landing still, mirrored
          + blurred + slow-panning behind itself, floating title,
          glitch ticker. Fades out on tap 1. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 40,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          color: "#00ffff",
          transition: "opacity 1.2s ease-out",
          opacity: appState === "LANDING" ? 1 : 0,
          pointerEvents: appState === "LANDING" ? "auto" : "none",
          background: `linear-gradient(rgba(1,1,3,0.35), rgba(1,1,3,0.75)), url('${OMEGA_LANDING_IMAGE}') center/cover no-repeat`,
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            background: `url('${OMEGA_LANDING_IMAGE}') center/cover no-repeat`,
            transform: "scaleX(-1)",
            filter: "blur(1.5px) brightness(1.15) contrast(1.1)",
            animation: "omegaSlowPan 50s linear infinite",
            opacity: 0.9,
          }}
        />
        <h1 style={{ position: "relative", zIndex: 2, fontSize: "clamp(1.5rem, 5vw, 3rem)", letterSpacing: "6px", padding: "0 20px", color: "#00ffff", textShadow: "0 0 25px #00ffff, 0 0 60px #00ffff, 0 0 90px #0088ff", margin: 0, animation: "omegaFloat 4.5s ease-in-out infinite" }}>
          THE OMEGA ARCH
        </h1>
        <p style={{ position: "relative", zIndex: 2, fontSize: "clamp(0.85rem, 2.5vw, 1.15rem)", letterSpacing: "4px", color: "#00ffcc", marginTop: "18px", animation: "omegaTicker 1.6s linear infinite, omegaGlitch 0.4s infinite" }}>
          TAP TO INITIALIZE
        </p>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: "12%",
          width: "100%",
          textAlign: "center",
          color: "#00ffff",
          fontSize: "clamp(1rem, 3vw, 1.5rem)",
          letterSpacing: "5px",
          textShadow: "0 0 15px #00ffff",
          transition: "opacity 1.5s ease-in",
          pointerEvents: "none",
          zIndex: 41,
          opacity: hint ? 1 : 0,
        }}
      >
        {hint}
      </div>
    </div>
  );
}
