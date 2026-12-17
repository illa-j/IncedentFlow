import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Int16BufferAttribute,
  MathUtils,
  Sphere,
  Uint8BufferAttribute,
  Vector3,
} from 'three';
import { GLOBE_DOT_POSITIONS, GLOBE_DOT_RANDOMS } from '../data/globeDots';
import { GLOBE_RADIUS } from './globeMath';

const DOT_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uRadius;
  uniform float uSize;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  attribute float aRandom;

  varying vec3 vColor;
  varying float vOpacity;

  void main() {
    vec3 unitPosition = position;
    vec3 spherePosition = unitPosition * uRadius;

    float swirl = sin(unitPosition.x * 3.6 + unitPosition.z * 2.8 + unitPosition.y * 1.9);
    float colorMix = smoothstep(-0.9, 0.9, unitPosition.y * 0.3 + swirl * 0.55 + 0.15);
    vec3 baseColor = mix(uColorA, uColorB, colorMix);

    float scan = sin(unitPosition.y * 11.0 - uTime * 1.15);
    scan = pow(max(scan, 0.0), 9.0);

    float twinkle = 0.76 + 0.24 * sin(uTime * 1.35 + aRandom * 38.0);

    vColor = baseColor * (0.95 + scan * 2.2);
    vOpacity = uOpacity * twinkle * (0.5 + aRandom * 0.5 + scan * 0.55);

    vec4 viewPosition = modelViewMatrix * vec4(spherePosition, 1.0);
    float size = uSize * (0.68 + aRandom * 0.85) * uPixelRatio;
    gl_PointSize = clamp(size / max(0.1, -viewPosition.z), 1.0, 9.0);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const DOT_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vOpacity;

  void main() {
    vec2 offset = gl_PointCoord - vec2(0.5);
    float distanceToCenter = length(offset);
    if (distanceToCenter > 0.5) discard;

    float core = smoothstep(0.5, 0.06, distanceToCenter);
    float alpha = core * vOpacity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(vColor, alpha);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const CORE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDirection;
  varying vec3 vUnitPosition;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDirection = normalize(-viewPosition.xyz);
    vUnitPosition = normalize(position);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const CORE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uIndigo;
  uniform vec3 uEmerald;
  uniform float uTime;

  varying vec3 vNormalView;
  varying vec3 vViewDirection;
  varying vec3 vUnitPosition;

  void main() {
    vec3 normal = normalize(vNormalView);
    vec3 viewDirection = normalize(vViewDirection);

    float fresnel = pow(1.0 - clamp(dot(normal, viewDirection), 0.0, 1.0), 3.0);
    float key = clamp(dot(normal, normalize(vec3(-0.55, 0.72, 0.64))), 0.0, 1.0);

    vec3 base = mix(vec3(0.013, 0.013, 0.02), vec3(0.048, 0.05, 0.078), key);
    vec3 rimColor = mix(uIndigo, uEmerald, smoothstep(-0.75, 0.9, vUnitPosition.y));
    float scan = smoothstep(0.992, 1.0, sin(vUnitPosition.y * 8.0 - uTime * 0.4));

    vec3 color = base + rimColor * fresnel * 0.34 + rimColor * scan * 0.035;

    gl_FragColor = vec4(color, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDirection;
  varying vec3 vUnitPosition;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDirection = normalize(-viewPosition.xyz);
    vUnitPosition = normalize(position);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uIndigo;
  uniform vec3 uEmerald;
  uniform float uTime;

  varying vec3 vNormalView;
  varying vec3 vViewDirection;
  varying vec3 vUnitPosition;

  void main() {
    float rim = pow(1.0 - clamp(dot(normalize(vNormalView), normalize(vViewDirection)), 0.0, 1.0), 3.2);
    float pulse = 0.82 + 0.18 * sin(vUnitPosition.y * 7.0 + uTime * 0.35);
    vec3 color = mix(uIndigo, uEmerald, smoothstep(-0.5, 0.85, vUnitPosition.y));

    gl_FragColor = vec4(color, rim * 0.4 * pulse);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

interface SurfaceLayerProps {
  readonly reducedMotion: boolean;
}

function DotField({ reducedMotion }: SurfaceLayerProps) {
  const geometry = useMemo(() => {
    const result = new BufferGeometry();
    result.setAttribute(
      'position',
      new Int16BufferAttribute(GLOBE_DOT_POSITIONS, 3, true),
    );
    result.setAttribute(
      'aRandom',
      new Uint8BufferAttribute(GLOBE_DOT_RANDOMS, 1, true),
    );
    result.boundingSphere = new Sphere(new Vector3(), GLOBE_RADIUS * 1.1);
    return result;
  }, []);

  const coreUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uRadius: { value: GLOBE_RADIUS * 1.002 },
      uSize: { value: 11.5 },
      uOpacity: { value: 0.94 },
      uColorA: { value: new Color('#2dd4bf') },
      uColorB: { value: new Color('#6366f1') },
    }),
    [],
  );

  const glowUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uRadius: { value: GLOBE_RADIUS * 1.006 },
      uSize: { value: 31 },
      uOpacity: { value: 0.11 },
      uColorA: { value: new Color('#10b981') },
      uColorB: { value: new Color('#6366f1') },
    }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    const time = reducedMotion ? 1.35 : state.clock.elapsedTime;
    const pixelRatio = Math.min(state.gl.getPixelRatio(), 2);

    coreUniforms.uTime.value = time;
    coreUniforms.uPixelRatio.value = pixelRatio;
    glowUniforms.uTime.value = time;
    glowUniforms.uPixelRatio.value = pixelRatio;
  });

  return (
    <>
      <points geometry={geometry} frustumCulled={false} renderOrder={1} visible>
        <shaderMaterial
          uniforms={glowUniforms}
          vertexShader={DOT_VERTEX_SHADER}
          fragmentShader={DOT_FRAGMENT_SHADER}
          transparent
          depthWrite={false}
          depthTest
          blending={AdditiveBlending}
        />
      </points>
      <points geometry={geometry} frustumCulled={false} renderOrder={2}>
        <shaderMaterial
          uniforms={coreUniforms}
          vertexShader={DOT_VERTEX_SHADER}
          fragmentShader={DOT_FRAGMENT_SHADER}
          transparent
          depthWrite={false}
          depthTest
          blending={AdditiveBlending}
        />
      </points>
    </>
  );
}

export function GlobeCore({ reducedMotion }: SurfaceLayerProps) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIndigo: { value: new Color('#6366f1') },
      uEmerald: { value: new Color('#10b981') },
    }),
    [],
  );

  useFrame((state) => {
    uniforms.uTime.value = reducedMotion ? 0.6 : state.clock.elapsedTime;
  });

  return (
    <mesh renderOrder={0}>
      <sphereGeometry args={[GLOBE_RADIUS * 0.988, 96, 96]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={CORE_VERTEX_SHADER}
        fragmentShader={CORE_FRAGMENT_SHADER}
      />
    </mesh>
  );
}

function Graticule() {
  const geometry = useMemo(() => {
    const positions: number[] = [];
    const colors: number[] = [];
    const segments = 72;

    const emerald = new Color('#10b981').multiplyScalar(0.22);
    const indigo = new Color('#6366f1').multiplyScalar(0.3);
    const equator = new Color('#818cf8').multiplyScalar(0.48);
    const radius = GLOBE_RADIUS * 0.999;

    const pushSegment = (
      aLat: number,
      aLon: number,
      bLat: number,
      bLon: number,
      color: Color,
    ) => {
      const a = {
        x: Math.cos(aLat) * Math.cos(aLon),
        y: Math.sin(aLat),
        z: Math.cos(aLat) * Math.sin(aLon),
      };
      const b = {
        x: Math.cos(bLat) * Math.cos(bLon),
        y: Math.sin(bLat),
        z: Math.cos(bLat) * Math.sin(bLon),
      };

      positions.push(
        a.x * radius,
        a.y * radius,
        a.z * radius,
        b.x * radius,
        b.y * radius,
        b.z * radius,
      );
      colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
    };

    // Parallels.
    for (let latitude = -75; latitude <= 75; latitude += 15) {
      const lat = MathUtils.degToRad(latitude);
      const color = latitude === 0 ? equator : emerald;

      for (let step = 0; step < segments; step += 1) {
        const aLon = (step / segments) * Math.PI * 2;
        const bLon = ((step + 1) / segments) * Math.PI * 2;
        pushSegment(lat, aLon, lat, bLon, color);
      }
    }

    // Meridians.
    for (let longitude = 0; longitude < 180; longitude += 15) {
      const lon = MathUtils.degToRad(longitude);

      for (let step = 0; step < segments; step += 1) {
        const aLat = -Math.PI / 2 + (step / segments) * Math.PI;
        const bLat = -Math.PI / 2 + ((step + 1) / segments) * Math.PI;
        pushSegment(aLat, lon, bLat, lon, indigo);
      }
    }

    const result = new BufferGeometry();
    result.setAttribute('position', new Float32BufferAttribute(positions, 3));
    result.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return result;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <lineSegments geometry={geometry} renderOrder={1}>
      <lineBasicMaterial
        vertexColors
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </lineSegments>
  );
}

function Atmosphere({ reducedMotion }: SurfaceLayerProps) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIndigo: { value: new Color('#818cf8') },
      uEmerald: { value: new Color('#34d399') },
    }),
    [],
  );

  useFrame((state) => {
    uniforms.uTime.value = reducedMotion ? 0.4 : state.clock.elapsedTime;
  });

  return (
    <mesh renderOrder={4} scale={1.075}>
      <sphereGeometry args={[GLOBE_RADIUS, 96, 96]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={ATMOSPHERE_VERTEX_SHADER}
        fragmentShader={ATMOSPHERE_FRAGMENT_SHADER}
        transparent
        depthWrite={false}
        depthTest
        blending={AdditiveBlending}
      />
    </mesh>
  );
}

export function GlobeSurface({ reducedMotion }: SurfaceLayerProps) {
  return (
    <group>
      <GlobeCore reducedMotion={reducedMotion} />
      <Graticule />
      <DotField reducedMotion={reducedMotion} />
      <Atmosphere reducedMotion={reducedMotion} />
    </group>
  );
}
