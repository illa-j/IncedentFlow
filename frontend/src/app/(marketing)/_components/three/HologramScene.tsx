'use client';

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { GlobeFallback } from './GlobeFallback';
import { HologramGlobe } from './HologramGlobe';
import { GLOBE_CAMERA_DISTANCE } from './globeMath';

interface HologramSceneProps {
  readonly reducedMotion: boolean;
}

export default function HologramScene({ reducedMotion }: HologramSceneProps) {
  return (
    <div className="scene-enter absolute inset-0 cursor-grab active:cursor-grabbing">
      <Canvas
        dpr={[1, 1.75]}
        camera={{
          position: [0, 0.1, GLOBE_CAMERA_DISTANCE],
          fov: 38,
          near: 0.1,
          far: 20,
        }}
        frameloop={reducedMotion ? 'demand' : 'always'}
        flat
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        }}
        fallback={<GlobeFallback />}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <Suspense fallback={null}>
          <HologramGlobe reducedMotion={reducedMotion} />
        </Suspense>
      </Canvas>
    </div>
  );
}
