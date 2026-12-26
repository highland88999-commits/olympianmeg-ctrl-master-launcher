'use client';

// The Meaning of Life — contents replaced Dec 26 2026 (undecided
// batch 4) from Merlin's own repo
// highland88999-commits/Meaning-of-Life (private, last pushed
// 2026-09-05, "Artemis creation"): "The Meaning of Life —
// Visualizer", a raymarched consciousness core — Genesis,
// Interconnection, Transcendence. The fragment shader below is
// his, verbatim. This repo carried no telemetry or keys.
// Adapted to house law only: circle orbs under the screen
// (pause / words), catalog wrap on the header panel and orb
// faces, context-loss guard, pixel ratio capped at 1.5 so the
// 90-step raymarch holds up on a phone (his cap was 2).

import { useEffect, useRef, useState } from 'react';
import OrbButton from '@/components/world/OrbButton';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';

const WRAP = '/textures/worlds-sky-cosmic/meaning-of-life';

const VERT = `
  attribute vec2 a_position;
  void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`;

const FRAG = `
            #ifdef GL_FRAGMENT_PRECISION_HIGH
            precision highp float;
            #else
            precision mediump float;
            #endif

            uniform vec2 u_resolution;
            uniform float u_time;
            uniform vec2 u_mouse;

            #define PI 3.14159265359
            #define TWO_PI 6.28318530718
            #define MAX_STEPS 90
            #define MAX_DIST 22.0
            #define SURF_DIST 0.002

            // Rotation matrix
            mat2 rot(float a) {
                float c = cos(a), s = sin(a);
                return mat2(c, -s, s, c);
            }

            // Smooth minimum for organic, flowing fusion of forms
            float smin(float a, float b, float k) {
                float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
                return mix(b, a, h) - k * h * (1.0 - h);
            }

            // Sacred geometry & organic cosmic manifold
            vec4 map(vec3 p) {
                float t = u_time * 0.25;
                
                // Pulsing heartbeat rhythm of existence
                float beat = sin(u_time * 2.2) * exp(-pow(fract(u_time * 0.7) - 0.5, 2.0) * 12.0);
                float heartPulse = 0.5 + 0.08 * beat + 0.04 * sin(u_time * 6.0);

                // Central Consciousness Core: The divine spark / singularity
                float coreDist = length(p) - (heartPulse * 0.75);

                // Space folding: Fractal metamorphosis representing life's unfolding complexity
                vec3 q = p;
                
                // Slow transcendental rotation
                q.xz *= rot(t * 0.4);
                q.yz *= rot(t * 0.3);

                float scale = 1.0;
                float foldGlow = 0.0;
                
                // 4-fold dimensional recursion (tree of life / neural cosmic network)
                for(int i = 0; i < 4; i++) {
                    q = abs(q) - vec3(0.55, 0.75, 0.55) * (0.8 + 0.15 * sin(t * 0.6 + float(i)));
                    q.xy *= rot(0.6 + 0.1 * float(i) + t * 0.15);
                    q.yz *= rot(0.5 - t * 0.12);
                    
                    scale *= 1.42;
                    q *= 1.42;
                    
                    foldGlow += exp(-3.0 * abs(length(q) - 1.2));
                }

                // Gyroid biological tissue / quantum foam
                float gyroid = abs(dot(sin(q * 1.3), cos(q.zxy * 1.3))) / scale - 0.035;

                // Infinite filament strands (interconnected threads of destiny)
                float filaments = (length(q.xz) - 0.03 * scale) / scale;
                
                // Combine structures: Gyroid living tissue + Filament neural bridges
                float structure = smin(gyroid, filaments, 0.2 / scale);

                // Merge the outer complexity with the inner pure singularity
                float finalDist = smin(structure, coreDist, 0.35);

                return vec4(finalDist, coreDist, foldGlow, structure);
            }

            // Calculate Normal
            vec3 calcNormal(vec3 p) {
                float d = map(p).x;
                vec2 e = vec2(0.003, 0.0);
                vec3 n = d - vec3(
                    map(p - e.xyy).x,
                    map(p - e.yxy).x,
                    map(p - e.yyx).x
                );
                return normalize(n);
            }

            void main() {
                // Normalized coordinates with aspect ratio correction
                vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
                vec2 mouse = (u_mouse / u_resolution - 0.5) * 2.0;

                // Dynamic Camera Setup
                float camDist = 3.8 + 0.5 * sin(u_time * 0.15);
                float camAngleX = u_time * 0.08 + mouse.x * 1.2;
                float camAngleY = 0.35 + 0.2 * sin(u_time * 0.1) + mouse.y * 0.8;
                
                vec3 ro = vec3(
                    camDist * cos(camAngleX) * cos(camAngleY),
                    camDist * sin(camAngleY),
                    camDist * sin(camAngleX) * cos(camAngleY)
                );
                vec3 ta = vec3(0.0, 0.0, 0.0);
                
                // Camera Matrix
                vec3 ww = normalize(ta - ro);
                vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
                vec3 vv = cross(uu, ww);
                
                // Ray direction with subtle lens distortion (conscious perception warp)
                vec3 rd = normalize(uv.x * uu + uv.y * vv + (1.45 - 0.15 * length(uv)) * ww);

                // Volumetric Accumulation & Raymarching variables
                float dO = 0.0;
                vec3 col = vec3(0.0);
                
                // Atmospheric/Consciousness Glow Accumulators
                float coreGlow = 0.0;
                float auraGlow = 0.0;
                float quantumDust = 0.0;

                // Raymarch Loop
                for(int i = 0; i < MAX_STEPS; i++) {
                    vec3 p = ro + rd * dO;
                    vec4 res = map(p);
                    float dS = res.x;
                    float cDist = res.y;
                    float fGlow = res.z;
                    
                    // Energy glow accumulations along the ray path
                    coreGlow += exp(-cDist * 3.2) * (1.0 + 0.4 * sin(u_time * 4.0));
                    auraGlow += exp(-dS * 4.0) * (0.015 + 0.008 * fGlow);

                    // Quantum dust sparkling in cosmic field
                    float dustP = sin(p.x * 8.0 + u_time) * cos(p.y * 8.0 - u_time) * sin(p.z * 8.0);
                    quantumDust += max(0.0, dustP) * exp(-dO * 0.4) * 0.004;

                    if(dS < SURF_DIST || dO > MAX_DIST) break;
                    
                    // Non-linear step size for both speed and fine volumetric detail
                    dO += max(dS * 0.65, 0.018);
                }

                // Surface Rendering & Shading
                if(dO < MAX_DIST) {
                    vec3 p = ro + rd * dO;
                    vec3 n = calcNormal(p);
                    vec3 r = reflect(rd, n);
                    
                    // Multi-light arrangement: Divine Sun & Cosmic Violet Ambient
                    vec3 divineLightPos = vec3(0.0, 0.0, 0.0); // Light emanates from the center of self
                    vec3 lightDir = normalize(divineLightPos - p);
                    float internalLightDist = length(p);
                    
                    float diff = max(dot(n, -lightDir), 0.0);
                    float fresnel = pow(clamp(1.0 + dot(rd, n), 0.0, 1.0), 3.5);
                    float spec = pow(max(dot(r, -lightDir), 0.0), 16.0);
                    
                    // Iridescent color synthesis: Birth of elements & thoughts
                    vec3 baseColor = 0.5 + 0.5 * cos(vec3(0.0, 0.33, 0.67) * TWO_PI + internalLightDist * 1.5 - u_time * 0.3);
                    
                    // Gold of enlightenment & pure awareness
                    vec3 gold = vec3(1.0, 0.82, 0.45);
                    // Oceanic cyan of life & emergence
                    vec3 biolum = vec3(0.15, 0.85, 0.95);
                    // Deep cosmic amethyst of mystery
                    vec3 amethyst = vec3(0.45, 0.1, 0.65);
                    
                    vec3 matCol = mix(biolum, gold, smoothstep(1.8, 0.2, internalLightDist));
                    matCol = mix(matCol, amethyst, smoothstep(0.5, 2.5, internalLightDist) * 0.6);

                    // Composite direct lighting
                    col = matCol * (diff * 1.5 + 0.2) + fresnel * gold * 1.8 + spec * 0.8;
                    
                    // Attenuation through the cosmic ocean
                    col *= exp(-dO * 0.12);
                } else {
                    // Deep void of potentiality with distant stellar nebulae
                    float stars = pow(fract(sin(dot(rd.xy, vec2(12.9898, 78.233))) * 43758.5453), 24.0) * 1.5;
                    col = vec3(0.015, 0.01, 0.03) + vec3(0.9, 0.8, 1.0) * stars * (0.5 + 0.5 * sin(u_time * 2.0 + rd.z * 10.0));
                }

                // Add Volumetric Emissions (The Spirit / Meaning of Life layers)
                // 1. Central Divine Singularity (Golden Radiant Core)
                vec3 coreColor = vec3(1.0, 0.88, 0.5) * coreGlow * 0.045;
                
                // 2. Bioluminescent Neural Mesh (Cyan/Emerald life-force)
                vec3 auraColor = vec3(0.1, 0.75, 0.8) * auraGlow * 1.6;
                
                // 3. Ethereal Violet Transcendence Veil
                vec3 veilColor = vec3(0.6, 0.2, 0.8) * (auraGlow * 0.9);

                // 4. Stardust Particles (Sparks of consciousness)
                vec3 dustColor = vec3(1.0, 0.95, 0.8) * quantumDust * 2.5;

                // Composite all volumetric light sources
                col += coreColor + auraColor + veilColor + dustColor;

                // Central bloom blast
                float centerBloom = 1.0 / (1.0 + length(uv) * 4.0);
                col += vec3(1.0, 0.85, 0.6) * centerBloom * (0.15 + 0.08 * sin(u_time * 2.2));

                // Cinematic Color Grading & Tone Mapping (ACES filmic approx)
                col = max(vec3(0.0), col);
                col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);

                // Subtle Chromatic Vignette
                float vig = 1.0 - smoothstep(0.5, 1.4, length(uv));
                col *= vig;
                
                // Gamma correction
                col = pow(col, vec3(1.0 / 2.2));

                gl_FragColor = vec4(col, 1.0);
            }
        `;

export default function MeaningOfLifePage() {
  const canvasRef = useRef(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [words, setWords] = useState(true);
  const [faded, setFaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setFaded(true), 8000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext('webgl', {
      powerPreference: 'high-performance', antialias: false, depth: false, alpha: false,
    });
    if (!gl) { setFailed(true); return undefined; }
    const guard = guardCanvasContext(canvas, {
      label: 'MEANING OF LIFE',
      onRestored: () => guard.showFallback(),
    });

    const compile = (type, source) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { setFailed(true); guard.dispose(); return undefined; }
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFailed(true); guard.dispose(); return undefined;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1,
    ]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'a_position');
    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const mouseLoc = gl.getUniformLocation(program, 'u_mouse');

    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.5;
    let targetX = mouseX;
    let targetY = mouseY;
    const onMouse = (e) => { targetX = e.clientX; targetY = window.innerHeight - e.clientY; };
    const onTouch = (e) => {
      if (e.touches.length > 0) {
        targetX = e.touches[0].clientX;
        targetY = window.innerHeight - e.touches[0].clientY;
      }
    };
    window.addEventListener('mousemove', onMouse);
    window.addEventListener('touchmove', onTouch, { passive: true });

    let raf = 0;
    let elapsed = 0;
    let last = performance.now();
    const render = (now) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (pausedRef.current || guard.isLost()) return;
      elapsed += dt;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.floor((canvas.clientWidth || 1) * dpr);
      const h = Math.floor((canvas.clientHeight || 1) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      mouseX += (targetX - mouseX) * 0.04;
      mouseY += (targetY - mouseY) * 0.04;
      gl.useProgram(program);
      gl.enableVertexAttribArray(posLoc);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(
        mouseLoc,
        mouseX * (canvas.width / Math.max(window.innerWidth, 1)),
        mouseY * (canvas.height / Math.max(window.innerHeight, 1)),
      );
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMouse);
      window.removeEventListener('touchmove', onTouch);
      guard.dispose();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  };

  return (
    <main style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: '#000',
      color: '#fff', fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    }}>
      <header style={{
        padding: '14px 16px 8px', textAlign: 'center',
        background: `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url(${WRAP}-panel.jpg) center/cover`,
        borderBottom: '1px solid rgba(255,215,120,0.4)',
      }}>
        <h1 style={{
          margin: 0, letterSpacing: 4, fontSize: 'clamp(18px, 5.5vw, 30px)', fontWeight: 300,
          backgroundImage: `url(${WRAP}-letter.jpg)`, backgroundSize: 'cover',
          WebkitBackgroundClip: 'text', backgroundClip: 'text', color: '#ffe9b8',
        }}>THE MEANING OF LIFE</h1>
      </header>

      <section style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
        <canvas ref={canvasRef} aria-label="Raymarched consciousness core visualizer"
          style={{ flex: 1, width: '100%', minHeight: 0, display: 'block', touchAction: 'none' }} />
        {failed && (
          <p style={{ textAlign: 'center', padding: 20, margin: 0 }}>
            WebGL is not supported on this device, so the visualizer cannot open here.
          </p>
        )}
        {words && !failed && (
          <div style={{
            padding: '10px 16px 4px', textAlign: 'center', textTransform: 'uppercase',
            letterSpacing: '0.35em', fontSize: 11, lineHeight: 1.8,
            color: 'rgba(255,255,255,0.75)', opacity: faded ? 0.45 : 1,
            transition: 'opacity 1.5s ease', textShadow: '0 0 20px rgba(255,215,120,0.4)',
          }}>
            <span style={{
              display: 'block', fontSize: 14, fontWeight: 300,
              color: 'rgba(255,240,200,0.95)', letterSpacing: '0.5em', marginBottom: 4,
            }}>Genesis &bull; Interconnection &bull; Transcendence</span>
            The universe experiencing itself in perpetual creation
          </div>
        )}
      </section>

      <nav aria-label="Meaning of Life controls" style={{
        display: 'flex', gap: 14, justifyContent: 'center', alignItems: 'center',
        padding: '12px 16px calc(12px + env(safe-area-inset-bottom))', flexWrap: 'wrap',
      }}>
        <OrbButton size={72} accent="#ffd778" art={`${WRAP}-orbs.jpg`} active={paused}
          ariaLabel={paused ? 'Resume the visualizer' : 'Pause the visualizer'} onClick={togglePause}>
          <span>{paused ? 'PLAY' : 'PAUSE'}</span>
        </OrbButton>
        <OrbButton size={64} accent="#7fe7f2" art={`${WRAP}-orbs.jpg`} active={words}
          ariaLabel={words ? 'Hide the words' : 'Show the words'} onClick={() => setWords(!words)}>
          <span>WORDS</span>
        </OrbButton>
      </nav>
    </main>
  );
}
