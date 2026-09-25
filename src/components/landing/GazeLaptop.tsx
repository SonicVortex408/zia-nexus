import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/** Pointer in normalized [-1,1] space. Later: swap for Kalman-filtered gaze (src/core/signal). */
const pointer = { x: 0, y: 0 };

function Laptop() {
  const group = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const pupil = useRef<THREE.Mesh>(null);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const k = 1 - Math.exp(-6 * dt);
    if (group.current) {
      group.current.rotation.y += (pointer.x * 0.5 - group.current.rotation.y) * k;
      group.current.rotation.x += (-pointer.y * 0.2 - group.current.rotation.x) * k;
    }
    if (lid.current) lid.current.rotation.x += (-1.85 + pointer.y * 0.12 - lid.current.rotation.x) * k;
    if (pupil.current) {
      pupil.current.position.x += (pointer.x * 0.35 - pupil.current.position.x) * k;
      pupil.current.position.y += (0.95 + pointer.y * 0.22 - pupil.current.position.y) * k;
    }
  });

  return (
    <group ref={group} position={[0, -0.7, 0]}>
      <RoundedBox args={[3.2, 0.12, 2.2]} radius={0.05} castShadow>
        <meshStandardMaterial color="#c9ccd1" metalness={0.9} roughness={0.25} />
      </RoundedBox>
      <mesh position={[0, 0.065, 0.25]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[2.7, 1.1]} />
        <meshStandardMaterial color="#1b1d22" roughness={0.8} />
      </mesh>
      <group ref={lid} position={[0, 0.06, -1.1]} rotation-x={-1.85}>
        <RoundedBox args={[3.2, 0.08, 2.1]} radius={0.04} position={[0, 0, 1.05]}>
          <meshStandardMaterial color="#c9ccd1" metalness={0.9} roughness={0.25} />
        </RoundedBox>
        <group position={[0, -0.045, 1.05]} rotation-x={Math.PI / 2}>
          <mesh>
            <planeGeometry args={[2.95, 1.85]} />
            <meshStandardMaterial color="#0b1020" emissive="#1a1030" emissiveIntensity={0.6} />
          </mesh>
          {/* "Eye" on screen that follows the cursor */}
          <mesh position={[0, 0, 0.005]}>
            <circleGeometry args={[0.55, 48]} />
            <meshBasicMaterial color="#f3efe6" />
          </mesh>
          <mesh ref={pupil} position={[0, 0.95, 0.01]} scale={[1, 1, 1]}>
            <circleGeometry args={[0.2, 32]} />
            <meshBasicMaterial color="#f08a24" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function GazeLaptop() {
  const wrap = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onVis = () => setActive(!document.hidden);
    window.addEventListener("pointermove", onMove);
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([en]) => setActive(en.isIntersecting && !document.hidden));
    if (wrap.current) io.observe(wrap.current);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
    };
  }, []);

  if (reduced) {
    return <div ref={wrap} className="h-full w-full rounded-3xl bg-[radial-gradient(circle_at_60%_40%,var(--amber-glow),transparent_60%)]" />;
  }

  return (
    <div ref={wrap} className="h-full w-full">
      <Canvas frameloop={active ? "always" : "never"} dpr={[1, 1.75]} camera={{ position: [0, 1.2, 5.2], fov: 38 }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 5, 4]} intensity={1.4} />
        <Environment resolution={128}>
          <Lightformer intensity={2} position={[0, 5, 0]} scale={[10, 10, 1]} />
          <Lightformer intensity={1.5} color="#f0a050" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
          <Lightformer intensity={1} color="#8aa0ff" position={[5, 1, 1]} rotation-y={-Math.PI / 2} scale={[20, 1, 1]} />
        </Environment>
        <Laptop />
      </Canvas>
    </div>
  );
}
