'use client';
import { Text, Billboard } from '@react-three/drei';

// Sign text law: readable from BOTH sides, never mirrored.
// Two faces back-to-back with an OPAQUE non-see-through barrier
// plate between them, so neither face ghosts through the other.
export default function SignText({ children, position = [0, 0, 0], fontSize = 1, color = '#ffffff',
    maxWidth, plateWidth, plateHeight, outlineWidth = 0.035, billboard = false, onPointerDown }) {
    const w = plateWidth || Math.max(2.2, String(children || '').length * fontSize * 0.62);
    const h = plateHeight || fontSize * 1.7;
    const face = (rotY, z) => (
        <Text font="/fonts/DejaVuSans.ttf" position={[0, 0, z]} rotation={[0, rotY, 0]}
            fontSize={fontSize} color={color} anchorX="center" anchorY="middle"
            maxWidth={maxWidth} textAlign="center"
            outlineWidth={outlineWidth} outlineColor="#000000" onPointerDown={onPointerDown}>
            {children}
        </Text>
    );
    const inner = (
        <group>
            {/* Opaque plate between the text faces. IGNORE_ named
                (Merlin Dec 26 18:40, no-barrier law): the unnamed
                plate was a WALL to the bike's forward ray — the
                tunnel INSIDE LANE sign stopped Neo at the arc.
                Signs are visuals, never barriers. */}
            <mesh name="IGNORE_SignPlate">
                <boxGeometry args={[w, h, 0.09]} />
                <meshStandardMaterial color="#05070d" roughness={0.85} metalness={0.2} />
            </mesh>
            {face(0, 0.07)}
            {face(Math.PI, -0.07)}
        </group>
    );
    return billboard
        ? <Billboard position={position}>{inner}</Billboard>
        : <group position={position}>{inner}</group>;
}
