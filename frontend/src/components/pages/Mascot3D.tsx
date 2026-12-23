"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Suspense, useRef } from "react";
import type { Group } from "three";

function Model() {
    const { scene } = useGLTF("/models/mascot10.glb");

    const modelRef = useRef<Group>(null);

    useFrame((state) => {
        if (!modelRef.current) return;

        // Đung đưa nhẹ
        modelRef.current.position.y =
            Math.sin(state.clock.elapsedTime * 2) * 0.05 - 0.35; // Giữ vị trí cân đối khi chuyển động

        // Xoay nhẹ qua lại
        modelRef.current.rotation.y =
            Math.sin(state.clock.elapsedTime * 0.8) * 0.12;
    });

    return (
      <primitive
  ref={modelRef}
  object={scene}
  scale={0.78}
  position={[0, -0.25, 0]}
/>
    );
}

interface Mascot3DProps {
    className?: string;
}

export default function Mascot3D({
    className = "",
}: Mascot3DProps) {
    return (
        <div className={`w-full h-full ${className}`}>
            <Canvas
                camera={{
                    position: [0, 0, 7.5], // Lùi nhẹ camera để chứa đủ hình dạng khi xoay đung đưa
                    fov: 40,
                }}
                gl={{
                    alpha: true,
                    antialias: true,
                }}
            >
                <ambientLight intensity={1.8} />
                <hemisphereLight args={["#ffffff", "#d8e6ff", 1.2]} />

                <directionalLight
                    position={[3, 5, 5]}
                    intensity={2.5}
                />
                <directionalLight
                    position={[-4, 2, -3]}
                    intensity={1.2}
                />

                <Suspense fallback={null}>
                    <Model />
                </Suspense>
            </Canvas>
        </div>
    );
}

useGLTF.preload("/models/mascot10.glb");