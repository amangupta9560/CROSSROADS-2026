import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function SunstoneMistWorld({ pointerRef, reducedMotion }) {
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const rate = 1 - Math.exp(-dt * 3.5);
    const tx = reducedMotion ? 0 : pointerRef.current.x * 0.35;
    const ty = reducedMotion ? 0.6 : 0.6 + pointerRef.current.y * 0.2;

    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, tx, rate);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, ty, rate);
    state.camera.position.z = 8.4;
    state.camera.lookAt(0, 0.4, 0);
  });

  return (
    <>
      <fogExp2 attach="fog" args={['#f5f6fa', 0.06]} />
      <ambientLight intensity={0.85} color="#ffffff" />
      <directionalLight position={[5, 8, 5]} intensity={1.1} color="#dec8a0" />

      {!reducedMotion && (
        <>
          <Sparkles count={36} scale={[12, 6, 8]} size={2.2} speed={0.28} opacity={0.42} color="#c88c32" />
          <Sparkles count={24} scale={[12, 6, 8]} size={1.8} speed={0.24} opacity={0.32} color="#223668" />
        </>
      )}
    </>
  );
}

export default function RegistrationVaultBackdrop({ reducedMotion, onWebGLError }) {
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion) return undefined;
    const onMove = (e) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.2, 8.4], fov: 44, near: 0.1, far: 45 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        if (!gl.getContext()) onWebGLError?.();
      }}
      style={{ pointerEvents: 'none' }}
      className="w-full h-full !pointer-events-none"
    >
      <SunstoneMistWorld pointerRef={pointerRef} reducedMotion={reducedMotion} />
    </Canvas>
  );
}
