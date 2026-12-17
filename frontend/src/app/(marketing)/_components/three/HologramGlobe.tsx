import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, type Group } from 'three';
import { GlobeSurface } from './GlobeSurface';
import { GLOBE_INITIAL_YAW } from './globeMath';

interface HologramGlobeProps {
  readonly reducedMotion: boolean;
}

const AUTO_ROTATE_SPEED = 0.052;
const AUTO_RESUME_DELAY_MS = 1800;
const DRAG_YAW_SPEED = 0.0052;
const DRAG_PITCH_SPEED = 0.0032;
const PITCH_LIMIT = 0.58;
const MAX_YAW_VELOCITY = 4;
const MAX_PITCH_VELOCITY = 2.4;
const INERTIA_DAMPING = 4.5;

export function HologramGlobe({ reducedMotion }: HologramGlobeProps) {
  const tiltRef = useRef<Group>(null);
  const dragRef = useRef<Group>(null);
  const spinRef = useRef<Group>(null);
  const activePointerRef = useRef<number | null>(null);
  const lastInteractionRef = useRef(0);
  const lastPointerRef = useRef({ x: 0, y: 0, time: 0 });
  const velocityRef = useRef({ pitch: 0, yaw: 0 });
  const { gl } = useThree();

  useEffect(() => {
    const element = gl.domElement;

    const finishDrag = (event?: PointerEvent) => {
      if (activePointerRef.current === null) return;

      if (event && element.hasPointerCapture(event.pointerId)) {
        element.releasePointerCapture(event.pointerId);
      }

      activePointerRef.current = null;
      lastInteractionRef.current = performance.now();
      element.style.cursor = 'grab';
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      if (activePointerRef.current !== null) return;

      event.preventDefault();
      activePointerRef.current = event.pointerId;
      lastInteractionRef.current = performance.now();
      lastPointerRef.current = {
        x: event.clientX,
        y: event.clientY,
        time: performance.now(),
      };
      velocityRef.current = { pitch: 0, yaw: 0 };
      element.setPointerCapture(event.pointerId);
      element.style.cursor = 'grabbing';
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (activePointerRef.current !== event.pointerId) return;

      event.preventDefault();
      const drag = dragRef.current;
      if (!drag) return;

      const now = performance.now();
      const previous = lastPointerRef.current;
      const deltaSeconds = Math.max((now - previous.time) / 1000, 1 / 120);
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;

      const yawDelta = dx * DRAG_YAW_SPEED;
      const pitchDelta = dy * DRAG_PITCH_SPEED;

      drag.rotation.y += yawDelta;
      drag.rotation.x = MathUtils.clamp(
        drag.rotation.x + pitchDelta,
        -PITCH_LIMIT,
        PITCH_LIMIT,
      );

      velocityRef.current = {
        pitch: MathUtils.clamp(
          pitchDelta / deltaSeconds,
          -MAX_PITCH_VELOCITY,
          MAX_PITCH_VELOCITY,
        ),
        yaw: MathUtils.clamp(
          yawDelta / deltaSeconds,
          -MAX_YAW_VELOCITY,
          MAX_YAW_VELOCITY,
        ),
      };

      lastPointerRef.current = {
        x: event.clientX,
        y: event.clientY,
        time: now,
      };
      lastInteractionRef.current = now;
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerId !== activePointerRef.current) return;
      finishDrag(event);
    };

    const handleLostCapture = (event: PointerEvent) => {
      if (event.pointerId === activePointerRef.current) finishDrag();
    };

    const handleWindowBlur = () => finishDrag();

    element.addEventListener('pointerdown', handlePointerDown);
    element.addEventListener('pointermove', handlePointerMove);
    element.addEventListener('pointerup', handlePointerUp);
    element.addEventListener('pointercancel', handlePointerUp);
    element.addEventListener('lostpointercapture', handleLostCapture);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      element.removeEventListener('pointerdown', handlePointerDown);
      element.removeEventListener('pointermove', handlePointerMove);
      element.removeEventListener('pointerup', handlePointerUp);
      element.removeEventListener('pointercancel', handlePointerUp);
      element.removeEventListener('lostpointercapture', handleLostCapture);
      window.removeEventListener('blur', handleWindowBlur);
      element.style.cursor = '';
      activePointerRef.current = null;
    };
  }, [gl]);

  useFrame((state, delta) => {
    const drag = dragRef.current;
    const spin = spinRef.current;
    const dragging = activePointerRef.current !== null;

    if (drag) {
      if (!dragging) {
        if (reducedMotion) {
          velocityRef.current = { pitch: 0, yaw: 0 };
        } else {
          drag.rotation.y += velocityRef.current.yaw * delta;
          drag.rotation.x = MathUtils.clamp(
            drag.rotation.x + velocityRef.current.pitch * delta,
            -PITCH_LIMIT,
            PITCH_LIMIT,
          );

          const damping = Math.exp(-INERTIA_DAMPING * delta);
          velocityRef.current.yaw *= damping;
          velocityRef.current.pitch *= damping;

          if (Math.abs(velocityRef.current.yaw) < 0.002) {
            velocityRef.current.yaw = 0;
          }
          if (Math.abs(velocityRef.current.pitch) < 0.002) {
            velocityRef.current.pitch = 0;
          }
        }
      }

      if (
        spin &&
        !reducedMotion &&
        !dragging &&
        performance.now() - lastInteractionRef.current > AUTO_RESUME_DELAY_MS
      ) {
        spin.rotation.y += delta * AUTO_ROTATE_SPEED;
      }
    }

    if (tiltRef.current) {
      const targetX =
        reducedMotion || dragging ? 0.055 : 0.055 + state.pointer.y * 0.032;
      const targetY = reducedMotion || dragging ? 0 : state.pointer.x * 0.045;

      tiltRef.current.rotation.x = MathUtils.damp(
        tiltRef.current.rotation.x,
        targetX,
        3,
        delta,
      );
      tiltRef.current.rotation.y = MathUtils.damp(
        tiltRef.current.rotation.y,
        targetY,
        3,
        delta,
      );
    }
  });

  return (
    <group ref={tiltRef} rotation={[0.055, 0, 0]}>
      <group ref={dragRef}>
        <group ref={spinRef} rotation={[0, GLOBE_INITIAL_YAW, 0]}>
          <GlobeSurface reducedMotion={reducedMotion} />
        </group>
      </group>
    </group>
  );
}
