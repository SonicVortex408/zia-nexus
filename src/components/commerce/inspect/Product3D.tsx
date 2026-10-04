import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, RoundedBox } from "@react-three/drei";
import { forwardRef, useImperativeHandle, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Product } from "@/lib/catalog";
import type { ImageKey } from "@/data/catalog.types";

/**
 * Inspectable 3D figure for a cart item. The catalog has photos, not meshes, so each figure is a procedural
 * model of the product's type (headphones, watch, stand…) tinted with its colorway: a stand-in for a real
 * product scan. Drag to orbit, scroll/pinch to zoom; it turns slowly until the shopper takes over.
 */

// colorway words → finish
const SWATCHES: [RegExp, string, number][] = [
  [/titanium|silver|alumin|space grey/i, "#b9bcc1", 0.9],
  [/white|chalk|linen|sand|fog/i, "#e7e3dc", 0.1],
  [/mint/i, "#a8dcc6", 0.1], [/coral/i, "#f08a74", 0.1], [/rose/i, "#e9b2b4", 0.2], [/sky|blue/i, "#8fb8e6", 0.1],
  [/volt|green/i, "#c6e24a", 0.1], [/leather|brown|tan/i, "#7a4d32", 0.05], [/grey|graphite|carbon/i, "#4a4c52", 0.4],
  [/black|midnight|obsidian|stealth|anodised/i, "#2b2c31", 0.45],
];
export function finishFor(colorway: string) {
  const hit = SWATCHES.find(([re]) => re.test(colorway));
  return { color: hit?.[1] ?? "#3a3c42", metalness: hit?.[2] ?? 0.3 };
}

type M = { color: string; metalness: number };
const Body = ({ m, rough = 0.32 }: { m: M; rough?: number }) => <meshStandardMaterial color={m.color} metalness={m.metalness} roughness={rough} />;
const Dark = () => <meshStandardMaterial color="#141417" roughness={0.6} />;
const Glow = ({ color = "#9fd0ff", i = 1.4 }: { color?: string; i?: number }) => <meshStandardMaterial color={color} emissive={color} emissiveIntensity={i} toneMapped={false} />;

function Headphones({ m }: { m: M }) {
  return (
    <group position={[0, -0.15, 0]}>
      <mesh position={[0, 0.25, 0]}><torusGeometry args={[1, 0.07, 24, 64, Math.PI]} /><Body m={m} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1, -0.05, 0]} rotation={[0, 0, s * 0.06]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.46, 0.46, 0.3, 48]} /><Body m={m} /></mesh>
          <mesh position={[-s * 0.17, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.33, 0.11, 16, 48]} /><Dark /></mesh>
          <mesh position={[0, 0.42, 0]}><boxGeometry args={[0.08, 0.5, 0.12]} /><Body m={m} /></mesh>
        </group>
      ))}
    </group>
  );
}
function Earbuds({ m }: { m: M }) {
  return (
    <group position={[0, -0.25, 0]}>
      <RoundedBox args={[1.5, 0.75, 0.9]} radius={0.3} smoothness={6}><Body m={m} rough={0.2} /></RoundedBox>
      <group position={[0, 0.38, -0.45]} rotation={[-1.05, 0, 0]}>
        <RoundedBox args={[1.5, 0.25, 0.9]} radius={0.12} position={[0, 0.12, 0.45]} smoothness={6}><Body m={m} rough={0.2} /></RoundedBox>
      </group>
      {[-0.35, 0.35].map((x) => (
        <group key={x} position={[x, 0.55, 0.05]}>
          <mesh><sphereGeometry args={[0.22, 32, 24]} /><Body m={m} rough={0.15} /></mesh>
          <mesh position={[0, -0.28, 0]}><cylinderGeometry args={[0.07, 0.07, 0.4, 20]} /><Body m={m} rough={0.15} /></mesh>
        </group>
      ))}
      <mesh position={[0, -0.05, 0.46]}><circleGeometry args={[0.04, 16]} /><Glow color="#7dffb0" /></mesh>
    </group>
  );
}
function Watch({ m }: { m: M }) {
  return (
    <group rotation={[0.25, 0, 0]} scale={0.78}>
      <RoundedBox args={[1.1, 1.3, 0.35]} radius={0.22} smoothness={6}><Body m={m} rough={0.18} /></RoundedBox>
      <RoundedBox args={[0.92, 1.12, 0.05]} radius={0.16} position={[0, 0, 0.17]} smoothness={4}><meshStandardMaterial color="#050507" roughness={0.05} metalness={0.6} /></RoundedBox>
      <mesh position={[0, 0.12, 0.2]}><ringGeometry args={[0.22, 0.27, 48, 1, 0, Math.PI * 1.4]} /><Glow color="#7dffb0" /></mesh>
      <mesh position={[0, -0.2, 0.2]}><planeGeometry args={[0.4, 0.06]} /><Glow color="#ffffff" i={0.8} /></mesh>
      <mesh position={[0.6, 0.15, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, 0.12, 24]} /><Body m={m} /></mesh>
      {[1, -1].map((s) => <RoundedBox key={s} args={[0.8, 1.1, 0.12]} radius={0.05} position={[0, s * 1.1, -0.05]}><Dark /></RoundedBox>)}
    </group>
  );
}
function Speaker({ m }: { m: M }) {
  return (
    <group>
      <mesh><cylinderGeometry args={[0.7, 0.7, 2, 64]} /><Body m={m} rough={0.7} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0, -0.8 + i * 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.705, 0.012, 8, 64]} /><Dark /></mesh>)}
      <mesh position={[0, 1.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.6, 48]} /><Dark /></mesh>
      {[-0.25, 0, 0.25].map((x) => <mesh key={x} position={[x, 1.03, 0]}><cylinderGeometry args={[0.07, 0.07, 0.04, 20]} /><Body m={m} /></mesh>)}
      <mesh position={[0, 1.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.45, 0.48, 48]} /><Glow /></mesh>
    </group>
  );
}
function LaptopStand({ m }: { m: M }) {
  return (
    <group position={[0, -0.6, 0]} rotation={[0, -0.5, 0]}>
      <RoundedBox args={[1.9, 0.06, 1.2]} radius={0.03}><Body m={m} rough={0.25} /></RoundedBox>
      {[-0.75, 0.75].map((x) => (
        <group key={x} position={[x, 0.45, 0]}>
          <RoundedBox args={[0.12, 0.95, 0.12]} radius={0.04} rotation={[0.35, 0, 0]}><Body m={m} rough={0.25} /></RoundedBox>
        </group>
      ))}
      <group position={[0, 0.95, 0]} rotation={[-0.3, 0, 0]}>
        <RoundedBox args={[1.9, 0.06, 1.3]} radius={0.03}><Body m={m} rough={0.25} /></RoundedBox>
        {/* a laptop resting on it, for scale */}
        <RoundedBox args={[1.7, 0.05, 1.15]} radius={0.02} position={[0, 0.06, 0]}><meshStandardMaterial color="#9ea2a8" metalness={0.8} roughness={0.3} /></RoundedBox>
        <group position={[0, 0.08, -0.57]} rotation={[-1.75, 0, 0]}>
          <RoundedBox args={[1.7, 0.04, 1.1]} radius={0.02} position={[0, 0, 0.55]}><meshStandardMaterial color="#9ea2a8" metalness={0.8} roughness={0.3} /></RoundedBox>
          <mesh position={[0, 0.025, 0.55]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.55, 0.95]} /><meshStandardMaterial color="#0b0d12" emissive="#22324a" emissiveIntensity={0.6} /></mesh>
        </group>
      </group>
    </group>
  );
}
function Charger({ m }: { m: M }) {
  return (
    <group rotation={[0.5, 0, 0]}>
      <mesh><cylinderGeometry args={[1, 1.05, 0.2, 72]} /><Body m={m} rough={0.4} /></mesh>
      <mesh position={[0, 0.101, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.85, 64]} /><Dark /></mesh>
      <mesh position={[0, 0.105, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.88, 0.95, 72]} /><Glow color="#ffd7a1" i={2} /></mesh>
      <mesh position={[0, 0, -1.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.6, 12]} /><Dark /></mesh>
    </group>
  );
}
function Pouch({ m }: { m: M }) {
  return (
    <group rotation={[0.2, 0.4, 0]}>
      <RoundedBox args={[2, 1.2, 0.55]} radius={0.25} smoothness={6}><Body m={m} rough={0.8} /></RoundedBox>
      <mesh position={[0, 0.6, 0]}><boxGeometry args={[1.75, 0.04, 0.08]} /><meshStandardMaterial color="#c9a46a" metalness={0.9} roughness={0.25} /></mesh>
      <mesh position={[0.8, 0.6, 0.06]}><boxGeometry args={[0.1, 0.18, 0.04]} /><meshStandardMaterial color="#c9a46a" metalness={0.9} roughness={0.25} /></mesh>
      <mesh position={[0, 0, 0.285]}><planeGeometry args={[1.6, 0.8]} /><meshStandardMaterial color={m.color} roughness={0.95} transparent opacity={0.35} /></mesh>
    </group>
  );
}
function Keyboard({ m }: { m: M }) {
  const keys = useMemo(() => {
    const out: [number, number, number][] = [];
    const rows = [14, 14, 13, 12, 9];
    rows.forEach((n, r) => {
      const w = r === 4 ? 0.2 : 0.17;
      for (let i = 0; i < n; i++) out.push([-1.25 + i * (2.5 / 13) + (14 - n) * 0.06, 0.48 - r * 0.24, r === 4 && i === 4 ? 0.9 : w]);
    });
    return out;
  }, []);
  return (
    <group rotation={[0.75, 0, 0]}>
      <RoundedBox args={[2.8, 0.18, 1.4]} radius={0.07} smoothness={4}><Body m={m} rough={0.3} /></RoundedBox>
      {keys.map(([x, z, w], i) => (
        <RoundedBox key={i} args={[w, 0.1, 0.17]} radius={0.03} smoothness={2} position={[x + (w > 0.5 ? 0.4 : 0), 0.13, -z]}>
          <meshStandardMaterial color={i % 13 === 0 ? "#8fb8e6" : "#2a2b30"} roughness={0.55} />
        </RoundedBox>
      ))}
    </group>
  );
}

const MODELS: Record<ImageKey, (p: { m: M }) => ReactNode> = {
  headphones: Headphones, earbuds: Earbuds, watch: Watch, speaker: Speaker, laptopstand: LaptopStand, charger: Charger, pouch: Pouch, keyboard: Keyboard,
};

function Turntable({ spin, children }: { spin: React.MutableRefObject<boolean>; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  useFrame((state, dt) => {
    if (!g.current) return;
    // entrance: rise + scale in (the "morph" continues inside the canvas)
    t0.current ??= state.clock.elapsedTime;
    const k = Math.min(1, (state.clock.elapsedTime - t0.current) / 0.9);
    const e = 1 - Math.pow(1 - k, 3);
    g.current.scale.setScalar(0.6 + 0.4 * e);
    g.current.position.y = (1 - e) * -0.6;
    if (spin.current) g.current.rotation.y += Math.min(dt, 0.05) * 0.45;
  });
  return <group ref={g}>{children}</group>;
}

export interface Product3DHandle { reset(): void; rotate(by: number): void; toggleSpin(): boolean }

export const Product3D = forwardRef<Product3DHandle, { product: Product; onInteract?: () => void }>(function Product3D({ product, onInteract }, ref) {
  const controls = useRef<OrbitControlsImpl>(null);
  const spin = useRef(true);
  const m = finishFor(product.colorway);
  const Model = MODELS[product.imageKey] ?? Pouch;
  useImperativeHandle(ref, () => ({
    reset() { controls.current?.reset(); spin.current = true; },
    rotate(by) { const c = controls.current; if (!c) return; spin.current = false; c.setAzimuthalAngle(c.getAzimuthalAngle() + by); c.update(); },
    toggleSpin() { spin.current = !spin.current; return spin.current; },
  }));
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0.6, 4.6], fov: 38 }} gl={{ antialias: true, alpha: true }} aria-label={`3D model of ${product.name}`} role="img">
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 3]} intensity={1.6} />
      <directionalLight position={[-4, 2, -2]} intensity={0.5} />
      {/* local studio environment: no HDR download */}
      <Environment resolution={128}>
        <Lightformer intensity={2.2} position={[0, 4, 2]} scale={[8, 2, 1]} />
        <Lightformer intensity={1.2} position={[-4, 1, 3]} scale={[2, 6, 1]} />
        <Lightformer intensity={0.8} position={[4, 0, -2]} scale={[2, 6, 1]} />
      </Environment>
      <Turntable spin={spin}><Model m={m} /></Turntable>
      <ContactShadows position={[0, -1.25, 0]} opacity={0.35} scale={6} blur={2.4} far={3} />
      <OrbitControls
        ref={controls}
        makeDefault
        enablePan={false}
        minDistance={2.6}
        maxDistance={7}
        minPolarAngle={0.25}
        maxPolarAngle={Math.PI / 1.8}
        onStart={() => { spin.current = false; onInteract?.(); }}
      />
    </Canvas>
  );
});
