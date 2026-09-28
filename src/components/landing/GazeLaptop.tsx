import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer, MeshTransmissionMaterial } from "@react-three/drei";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const pointer = { x: 0, y: 0 };

function ChromeSculpture() {
  const root = useRef<THREE.Group>(null);
  const iris = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const ease = 1 - Math.exp(-3.5 * delta);
    if (root.current) {
      root.current.rotation.y += (pointer.x * 0.28 - root.current.rotation.y) * ease;
      root.current.rotation.x += (-pointer.y * 0.14 - root.current.rotation.x) * ease;
      root.current.position.y = Math.sin(state.clock.elapsedTime * 0.45) * 0.12;
    }
    if (iris.current) {
      iris.current.position.x += (pointer.x * 0.22 - iris.current.position.x) * ease;
      iris.current.position.y += (pointer.y * 0.15 - iris.current.position.y) * ease;
    }
    if (ring.current) ring.current.rotation.z += delta * 0.18;
  });

  return (
    <group ref={root} rotation={[-0.12, -0.35, 0.08]}>
      <Float speed={1.1} rotationIntensity={0.12} floatIntensity={0.25}>
        <mesh castShadow scale={[1.5, 1.08, 0.48]}>
          <sphereGeometry args={[1, 96, 64]} />
          <meshPhysicalMaterial color="#d7d9dc" metalness={1} roughness={0.08} clearcoat={1} clearcoatRoughness={0.05} />
        </mesh>
        <mesh position={[0, 0, 0.47]} scale={[0.78, 0.52, 0.08]}>
          <sphereGeometry args={[1, 64, 48]} />
          <meshPhysicalMaterial color="#050505" metalness={0.88} roughness={0.08} />
        </mesh>
        <mesh ref={iris} position={[0, 0, 0.57]}>
          <circleGeometry args={[0.19, 64]} />
          <meshPhysicalMaterial color="#f3f3f0" metalness={0.72} roughness={0.12} emissive="#bfc9d6" emissiveIntensity={0.22} />
        </mesh>
        <mesh position={[0, 0, 0.59]}>
          <circleGeometry args={[0.07, 48]} />
          <meshBasicMaterial color="#080808" />
        </mesh>
      </Float>

      <mesh ref={ring} rotation-x={Math.PI / 2} scale={[1.35, 1.35, 0.35]}>
        <torusGeometry args={[1.55, 0.025, 16, 128]} />
        <meshStandardMaterial color="#aeb4ba" metalness={1} roughness={0.12} />
      </mesh>

      <Float speed={1.6} rotationIntensity={0.35} floatIntensity={0.5}>
        <mesh position={[-2.2, -1.05, -0.2]} rotation={[0.4, 0.3, -0.55]}>
          <octahedronGeometry args={[0.36, 0]} />
          <meshPhysicalMaterial color="#d8dadd" metalness={1} roughness={0.08} />
        </mesh>
      </Float>
      <Float speed={1.3} rotationIntensity={0.3} floatIntensity={0.4}>
        <mesh position={[1.95, 1.25, -0.35]} rotation={[0.2, -0.4, 0.2]}>
          <torusKnotGeometry args={[0.28, 0.08, 80, 12]} />
          <meshPhysicalMaterial color="#cfd2d6" metalness={1} roughness={0.1} />
        </mesh>
      </Float>
      <mesh position={[0, -2.15, -0.6]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[2.25, 64]} />
        <MeshTransmissionMaterial transmission={0.85} thickness={0.5} roughness={0.16} chromaticAberration={0.04} color="#575b61" />
      </mesh>
    </group>
  );
}

export function GazeLaptop() {
  const wrap = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  const [reduced, setReduced] = useState(false);
  const three = useRef<{ gl: THREE.WebGLRenderer; scene: THREE.Scene } | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    const onMove = (event: PointerEvent) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    const onVisibility = () => setActive(!document.hidden);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting && !document.hidden));
    if (wrap.current) observer.observe(wrap.current);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
      const t = three.current;
      if (t) {
        t.scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
          mats.forEach((m) => {
            Object.values(m).forEach((v) => { if (v instanceof THREE.Texture) v.dispose(); });
            m.dispose();
          });
        });
        t.scene.environment?.dispose();
        t.gl.renderLists.dispose();
        t.gl.dispose();
        t.gl.forceContextLoss();
        three.current = null;
      }
      if (import.meta.env.DEV) console.info("landing scene disposed");
    };
  }, []);

  return (
    <div ref={wrap} className="h-full w-full" aria-hidden="true">
      <Canvas
        frameloop={active && !reduced ? "always" : "never"}
        onCreated={({ gl, scene }) => { three.current = { gl, scene }; }}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.15, 7], fov: 35 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[4, 6, 5]} intensity={2.2} />
        <pointLight position={[-4, -1, 3]} intensity={8} color="#71829a" />
        <Environment resolution={128}>
          <Lightformer intensity={5} position={[0, 5, 2]} scale={[8, 8, 1]} />
          <Lightformer intensity={3} color="#9ba9bb" position={[-5, 1, 0]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} />
          <Lightformer intensity={2} color="#f0eee8" position={[5, 0, 1]} rotation-y={-Math.PI / 2} scale={[7, 1, 1]} />
        </Environment>
        <ChromeSculpture />
      </Canvas>
    </div>
  );
}