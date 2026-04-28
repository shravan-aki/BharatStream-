import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Color, Group } from "three";

function Atom() {
  const root = useRef<Group | null>(null);
  const ringA = useRef<Group | null>(null);
  const ringB = useRef<Group | null>(null);
  const ringC = useRef<Group | null>(null);

  const colors = useMemo(() => {
    return {
      core: new Color("#3b82f6"),
      glow: new Color("#60a5fa"),
      magenta: new Color("#a855f7"),
    };
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (root.current) root.current.rotation.y = t * 0.2;
    if (ringA.current) ringA.current.rotation.z = t * 0.9;
    if (ringB.current) ringB.current.rotation.x = t * 0.75;
    if (ringC.current) ringC.current.rotation.y = t * 0.6;
  });

  return (
    <group ref={root}>
      <ambientLight intensity={0.55} />
      <pointLight position={[1.8, 1.2, 2]} intensity={8} color={colors.glow} />

      <mesh>
        <sphereGeometry args={[0.23, 32, 32]} />
        <meshStandardMaterial
          color={colors.core}
          emissive={colors.glow}
          emissiveIntensity={2.6}
          roughness={0.25}
          metalness={0.2}
        />
      </mesh>

      <group ref={ringA} rotation={[0, 0, 0]} scale={[1.35, 0.72, 1]}>
        <mesh>
          <torusGeometry args={[0.6, 0.018, 12, 128]} />
          <meshBasicMaterial
            color={colors.glow}
            transparent
            opacity={1}
            blending={AdditiveBlending}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[0.6, 0.05, 16, 128]} />
          <meshBasicMaterial
            color={colors.magenta}
            transparent
            opacity={0.14}
            blending={AdditiveBlending}
          />
        </mesh>
      </group>

      <group ref={ringB} rotation={[Math.PI / 3, 0, Math.PI / 4]} scale={[1.25, 0.78, 1]}>
        <mesh>
          <torusGeometry args={[0.58, 0.018, 12, 128]} />
          <meshBasicMaterial
            color={colors.glow}
            transparent
            opacity={0.98}
            blending={AdditiveBlending}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[0.58, 0.05, 16, 128]} />
          <meshBasicMaterial
            color={colors.magenta}
            transparent
            opacity={0.12}
            blending={AdditiveBlending}
          />
        </mesh>
      </group>

      <group ref={ringC} rotation={[Math.PI / 2, Math.PI / 8, 0]} scale={[1.15, 0.86, 1]}>
        <mesh>
          <torusGeometry args={[0.56, 0.018, 12, 128]} />
          <meshBasicMaterial
            color={colors.glow}
            transparent
            opacity={0.96}
            blending={AdditiveBlending}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[0.56, 0.05, 16, 128]} />
          <meshBasicMaterial
            color={colors.magenta}
            transparent
            opacity={0.1}
            blending={AdditiveBlending}
          />
        </mesh>
      </group>
    </group>
  );
}

export function AnimatedLogo({ className }: { className?: string }) {
  return (
    <div className={className}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 2.2], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
        style={{ width: "100%", height: "100%", pointerEvents: "none" }}
      >
        <Atom />
      </Canvas>
    </div>
  );
}
