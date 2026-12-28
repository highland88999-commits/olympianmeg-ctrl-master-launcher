'use client';
// Frame border wrap (Merlin Dec 28 2026): the borders of
// the OMEGA TOWER title frame and the lightning door frames
// wear Merlin's blue graphic, correct from the centre
// vertical axis of the frame, out and down into the ground
// (lib/skyscraper/frame-border-wrap.js has the law). One
// shared texture load + one shared shader material for
// every border in the tower; each segment is a plane whose
// vertices carry their path distance s from the centre
// axis, and the shader flows the graphic along s:
// centre -> out along the top -> down the sides -> out
// along the ground apron. Mirrored repeat, no seams.
// IGNORE_ named: a border is a visual, never a wall.
import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
    FRAME_BORDER_FILE, FRAME_BORDER_TILE_M,
    FRAME_BORDER_FLOW_SPEED, frameBorderSegments,
} from '@/lib/skyscraper/frame-border-wrap';

let shared = null;
function sharedBorder() {
    if (shared) return shared;
    const tex = new THREE.TextureLoader().load(FRAME_BORDER_FILE);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.anisotropy = 8;
    const material = new THREE.ShaderMaterial({
        uniforms: {
            uTex: { value: tex },
            uTime: { value: 0 },
            uTile: { value: FRAME_BORDER_TILE_M },
            uSpeed: { value: FRAME_BORDER_FLOW_SPEED },
        },
        vertexShader: /* glsl */`
            attribute float aS;
            attribute float aAcross;
            varying float vS;
            varying float vAcross;
            void main() {
                vS = aS;
                vAcross = aAcross;
                gl_Position = projectionMatrix * modelViewMatrix
                    * vec4(position, 1.0);
            }
        `,
        fragmentShader: /* glsl */`
            uniform sampler2D uTex;
            uniform float uTime;
            uniform float uTile;
            uniform float uSpeed;
            varying float vS;
            varying float vAcross;
            void main() {
                vec2 uv = vec2(vS / uTile - uTime * uSpeed,
                               vAcross / uTile + 0.5);
                gl_FragColor = texture2D(uTex, uv);
            }
        `,
        side: THREE.DoubleSide,
        toneMapped: false,
    });
    shared = { tex, material };
    return shared;
}

// One border segment plane with path-distance attributes.
function segmentGeometry(seg) {
    const geo = new THREE.PlaneGeometry(seg.w, seg.h);
    const pos = geo.attributes.position;
    const s = new Float32Array(pos.count);
    const across = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const ly = pos.getY(i);
        if (seg.kind === 'top' || seg.kind === 'bottom') {
            // s = distance from the centre vertical axis.
            s[i] = Math.abs(seg.x + lx);
            across[i] = ly;
        } else if (seg.kind === 'side') {
            // s keeps growing from the top corner downward.
            s[i] = seg.sTop + (seg.h / 2 - ly);
            across[i] = lx;
        } else { // ground: local +Y maps to -Z after rotation
            s[i] = seg.sNear + (seg.h / 2 - ly);
            across[i] = lx;
        }
    }
    geo.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    geo.setAttribute('aAcross', new THREE.BufferAttribute(across, 1));
    return geo;
}

// Segment geometries cached by frame size: the hub wears
// this on 96 identical panels, ad panels repeat too — one
// geometry set per size, shared by every instance.
const geometryCache = new Map();
function cachedSegments(width, height, opts) {
    const key = [width, height, opts.bottom, opts.groundDrop, opts.groundRun, opts.border].join('|');
    if (!geometryCache.has(key)) {
        geometryCache.set(key, frameBorderSegments(width, height, opts)
            .map((seg) => ({ seg, geo: segmentGeometry(seg) })));
    }
    return geometryCache.get(key);
}

export default function FrameBorderWrap({
    width, height, bottom = true, groundDrop = 0, groundRun = 0,
    border = undefined, z = 0.02, onPointerDown = null,
}) {
    const { material } = sharedBorder();
    const segments = useMemo(
        () => cachedSegments(width, height, { bottom, groundDrop, groundRun, border }),
        [width, height, bottom, groundDrop, groundRun, border],
    );
    useFrame((state) => {
        material.uniforms.uTime.value = state.clock.elapsedTime;
    });
    return (
        <group>
            {segments.map(({ seg, geo }, i) => (
                <mesh
                    key={i}
                    name="IGNORE_FrameBorderWrap"
                    geometry={geo}
                    material={material}
                    position={[seg.x, seg.kind === 'ground' ? seg.y + 0.02 : seg.y, seg.kind === 'ground' ? seg.z : z]}
                    rotation={seg.kind === 'ground' ? [-Math.PI / 2, 0, 0] : [0, 0, 0]}
                    onPointerDown={onPointerDown || undefined}
                    dispose={null}
                />
            ))}
        </group>
    );
}
