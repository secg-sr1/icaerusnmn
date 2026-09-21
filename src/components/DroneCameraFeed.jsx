import React, { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store/useStore';

function CameraRig({ telemetrySource }) {
  const telemetry = useStore((state) => telemetrySource === 'trace'
    ? state.traceTelemetry
    : telemetrySource === 'path'
      ? state.pathGeneratorTelemetry
      : state.simulatorTelemetry);
  useFrame(({ camera }) => {
    const position = telemetry.position;
    if (!position) return;
    camera.position.set(position[0], position[1] - 0.2, position[2]);
    const heading = telemetry.heading || 0;
    if (telemetrySource === 'trace' || telemetrySource === 'path') {
      camera.up.set(Math.sin(heading), 0, Math.cos(heading));
      camera.lookAt(position[0], position[1] - 14, position[2]);
      return;
    }
    camera.up.set(0, 1, 0);
    camera.lookAt(
      position[0] + Math.sin(heading) * 13,
      position[1] - 4.2,
      position[2] + Math.cos(heading) * 13,
    );
  });
  return null;
}

export default function DroneCameraFeed({ pointCloud, darkMode, telemetrySource = 'simulator' }) {
  const sampled = useMemo(() => {
    if (!pointCloud?.points?.length) return null;
    const sourcePoints = pointCloud.points;
    const sourceColors = pointCloud.colors;
    const stride = Math.max(1, Math.ceil((sourcePoints.length / 3) / 90000));
    const count = Math.ceil((sourcePoints.length / 3) / stride);
    const positions = new Float32Array(count * 3);
    const colors = sourceColors ? new Uint8Array(count * 3) : null;
    let target = 0;
    for (let source = 0; source < sourcePoints.length; source += stride * 3) {
      positions[target] = sourcePoints[source];
      positions[target + 1] = sourcePoints[source + 1];
      positions[target + 2] = sourcePoints[source + 2];
      if (colors) {
        colors[target] = sourceColors[source];
        colors[target + 1] = sourceColors[source + 1];
        colors[target + 2] = sourceColors[source + 2];
      }
      target += 3;
    }
    return { positions, colors, count: target / 3 };
  }, [pointCloud]);

  if (!sampled) return null;
  return (
    <Canvas
      camera={{ fov: 68, near: 0.05, far: 600 }}
      gl={{ antialias: true, alpha: false }}
      style={{ position: 'absolute', inset: 0, background: darkMode ? '#101512' : '#e9ece9' }}
      aria-label="Live drone ISR camera stream"
    >
      <color attach="background" args={[darkMode ? '#101512' : '#e9ece9']} />
      <CameraRig telemetrySource={telemetrySource} />
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" array={sampled.positions} itemSize={3} count={sampled.count} />
          {sampled.colors && <bufferAttribute attach="attributes-color" array={sampled.colors} itemSize={3} count={sampled.count} normalized />}
        </bufferGeometry>
        <pointsMaterial size={0.045} vertexColors={Boolean(sampled.colors)} color={sampled.colors ? '#ffffff' : '#758078'} sizeAttenuation />
      </points>
    </Canvas>
  );
}
