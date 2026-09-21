import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store/useStore';

const MAX_ROUTE_POINTS = 64;

function sampleRoute(route) {
  if (!route.length) return Array.from({ length: MAX_ROUTE_POINTS }, () => new THREE.Vector3());
  if (route.length === 1) return Array.from({ length: MAX_ROUTE_POINTS }, () => new THREE.Vector3(...route[0]));
  const vectors = route.map((point) => new THREE.Vector3(...point));
  const cumulative = [0];
  for (let index = 1; index < vectors.length; index += 1) {
    cumulative.push(cumulative[index - 1] + vectors[index - 1].distanceTo(vectors[index]));
  }
  const total = cumulative.at(-1) || 1;
  return Array.from({ length: MAX_ROUTE_POINTS }, (_, index) => {
    const target = (index / (MAX_ROUTE_POINTS - 1)) * total;
    let segment = 0;
    while (segment < cumulative.length - 2 && cumulative[segment + 1] < target) segment += 1;
    const length = cumulative[segment + 1] - cumulative[segment] || 1;
    return new THREE.Vector3().lerpVectors(vectors[segment], vectors[segment + 1], (target - cumulative[segment]) / length);
  });
}

export default function ReconstructionPointCloud({ points, colors, bounds, darkMode, source = 'rows' }) {
  const materialRef = useRef();
  const traceRoute = useStore((state) => state.traceRoute);
  const sampledRoute = useMemo(() => sampleRoute(traceRoute), [traceRoute]);
  const uniforms = useMemo(() => ({
    uProgress: { value: 0 },
    uMin: { value: new THREE.Vector2(bounds.min[0], bounds.min[2]) },
    uSpan: { value: new THREE.Vector2(Math.max(0.001, bounds.max[0] - bounds.min[0]), Math.max(0.001, bounds.max[2] - bounds.min[2])) },
    uUseJson: { value: source === 'json' ? 1 : 0 },
    uRoute: { value: sampledRoute },
    uRadius: { value: Math.max(3.4, Math.min(bounds.max[0] - bounds.min[0], bounds.max[2] - bounds.min[2]) * 0.24) },
  }), [bounds, sampledRoute, source]);

  useFrame(() => {
    if (materialRef.current) materialRef.current.uniforms.uProgress.value = useStore.getState().traceVisualProgress;
  });

  return (
    <group>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={points} itemSize={3} count={points.length / 3} />
          {colors && <bufferAttribute attach="attributes-color" array={colors} itemSize={3} count={colors.length / 3} normalized />}
        </bufferGeometry>
        <pointsMaterial
          size={0.022}
          vertexColors={false}
          color={darkMode ? '#454947' : '#777b79'}
          transparent={false}
          opacity={1}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
      <points frustumCulled={false} renderOrder={2}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={points} itemSize={3} count={points.length / 3} />
          {colors && <bufferAttribute attach="attributes-color" array={colors} itemSize={3} count={colors.length / 3} normalized />}
        </bufferGeometry>
        <rawShaderMaterial
          key={`reconstruction-true-color-v3-${source}-${traceRoute.length}`}
          ref={materialRef}
          uniforms={uniforms}
          depthTest={false}
          depthWrite={false}
          vertexShader={`
          precision highp float;
          uniform mat4 modelViewMatrix;
          uniform mat4 projectionMatrix;
          attribute vec3 position;
          attribute vec3 color;
          varying vec3 vColor;
          varying float vScanned;
          uniform float uProgress;
          uniform vec2 uMin;
          uniform vec2 uSpan;
          uniform float uUseJson;
          uniform vec3 uRoute[${MAX_ROUTE_POINTS}];
          uniform float uRadius;

          float segmentDistance(vec2 point, vec2 start, vec2 end) {
            vec2 segment = end - start;
            float lengthSquared = max(dot(segment, segment), 0.0001);
            float amount = clamp(dot(point - start, segment) / lengthSquared, 0.0, 1.0);
            return length(point - (start + segment * amount));
          }

          void main() {
            vec2 normalizedPosition = clamp((position.xz - uMin) / uSpan, 0.0, 1.0);
            float rowPosition = clamp((normalizedPosition.y - 0.14) / 0.72, 0.0, 0.9999) * 11.0;
            float row = floor(rowPosition);
            float along = mod(row, 2.0) < 1.0 ? normalizedPosition.x : 1.0 - normalizedPosition.x;
            float routeProgress = (row + along) / 11.0;
            vScanned = 1.0 - smoothstep(uProgress + 0.018, uProgress + 0.04, routeProgress);
            if (uUseJson > 0.5) {
              vScanned = 0.0;
              float completedSegments = uProgress * float(${MAX_ROUTE_POINTS - 1});
              for (int index = 0; index < ${MAX_ROUTE_POINTS - 1}; index++) {
                float segmentIndex = float(index);
                if (segmentIndex > completedSegments) continue;
                vec2 segmentEnd = uRoute[index + 1].xz;
                if (segmentIndex + 1.0 > completedSegments) {
                  segmentEnd = mix(uRoute[index].xz, segmentEnd, completedSegments - segmentIndex);
                }
                float distanceToFlight = segmentDistance(position.xz, uRoute[index].xz, segmentEnd);
                vScanned = max(vScanned, 1.0 - smoothstep(uRadius * 0.78, uRadius, distanceToFlight));
              }
              if (uProgress >= 0.999) vScanned = 1.0;
            }
            vColor = color;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            gl_PointSize = max(2.0, 3.0 * (65.0 / max(1.0, -mvPosition.z)));
          }
        `}
          fragmentShader={`
          precision highp float;
          varying vec3 vColor;
          varying float vScanned;
          void main() {
            if (vScanned < 0.5) discard;
            vec2 centered = gl_PointCoord - vec2(0.5);
            if (dot(centered, centered) > 0.25) discard;
            gl_FragColor = vec4(vColor, 1.0);
          }
        `}
        />
      </points>
    </group>
  );
}
