'use client';
// components/combat/MedusaStatues.jsx — the shared statue
// render for realms without their own creature model to
// freeze (Merlin, Dec 28 2026: stone logic ALL realms).
// Pale stone, lifeless, NO health bar, no label. A crumbling
// statue is pale pieces on the ground; the hook removes it
// after exactly 3 s. Hosts with the creature's own model
// (Skyscraper's Demogorgon) render that in granite instead —
// same law, their geometry.
//
// Mount inside the host Canvas:
//   <MedusaStatues statues={statues.list} groundY={0} />
// groundY offsets statue y when the realm's ground is not
// the stored y (stored pos is the fall position).

const STONE = '#cfd2d8';
const PIECES = [
  [0, 0.16, 0, 0.42], [0.55, 0.12, 0.3, 0.3], [-0.5, 0.11, 0.35, 0.26],
  [0.35, 0.1, -0.5, 0.24], [-0.4, 0.13, -0.4, 0.3], [0.85, 0.08, -0.1, 0.18],
  [-0.8, 0.08, 0.05, 0.17], [0.1, 0.09, 0.75, 0.19], [-0.15, 0.08, -0.8, 0.16],
];

function StoneMaterial() {
  return (
    <meshStandardMaterial
      color={STONE} roughness={1} metalness={0}
      emissive="#2a2d33" emissiveIntensity={0.55}
    />
  );
}

export default function MedusaStatues({ statues = [], groundY = null, scale = 1 }) {
  return (
    <group>
      {(statues || []).map((s) => {
        const pos = Array.isArray(s.statuePos) ? s.statuePos : s.pos;
        if (!pos) return null;
        const y = groundY != null ? groundY : pos[1];
        return (
          <group
            key={s.id}
            position={[pos[0], y, pos[2]]}
            rotation={[0, Number.isFinite(s.statueHeading) ? s.statueHeading : 0, 0]}
            scale={scale}
          >
            {s.crumblingAtMs ? PIECES.map((c, ci) => (
              <mesh
                key={ci}
                position={[c[0], c[1], c[2]]}
                rotation={[ci * 0.7, ci * 1.3, ci * 0.4]}
              >
                <dodecahedronGeometry args={[c[3], 0]} />
                <StoneMaterial />
              </mesh>
            )) : (
              <>
                {/* The frozen figure: robe body + head, pale
                    stone, standing where it fell. */}
                <mesh position={[0, 1.05, 0]}>
                  <coneGeometry args={[0.55, 2.1, 10]} />
                  <StoneMaterial />
                </mesh>
                <mesh position={[0, 2.35, 0]}>
                  <sphereGeometry args={[0.3, 14, 12]} />
                  <StoneMaterial />
                </mesh>
                <mesh position={[0, 0.06, 0]}>
                  <cylinderGeometry args={[0.75, 0.85, 0.12, 18]} />
                  <StoneMaterial />
                </mesh>
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}
