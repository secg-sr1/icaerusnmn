import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Cone, Cylinder, Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import api from '../services/api'; // ✅ import your api service
import { Mavic3M } from './DroneSimulator';
import { useStore } from '../store/useStore';

function findGroundHome(route, bounds, points) {
  if (!route.length || !bounds) return null;
  const first = route[0];
  let groundY = bounds.min[1];
  let closest = Infinity;
  if (points) {
    for (let index = 0; index < points.length; index += 300) {
      const dx = points[index] - first.x;
      const dz = points[index + 2] - first.z;
      const distance = dx * dx + dz * dz;
      if (distance < closest) {
        closest = distance;
        groundY = points[index + 1];
      }
    }
  }
  return new THREE.Vector3(first.x, groundY + 0.18, first.z);
}

export default function DronePath({ bounds, points, darkMode, navigate = false }) {
  const [leavesPoints, setLeavesPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const droneRef = useRef();
  const propellerRefs = useRef([]);
  const luminanceRef = useRef();
  const travelledRef = useRef(0);
  const updateClockRef = useRef(0);
  const status = useStore((state) => state.traceStatus);
  const speed = useStore((state) => state.traceSpeed);
  const resetKey = useStore((state) => state.traceResetKey);
  const setStatus = useStore((state) => state.setTraceStatus);
  const setProgress = useStore((state) => state.setTraceProgress);
  const setVisualProgress = useStore((state) => state.setTraceVisualProgress);
  const setTraceTelemetry = useStore((state) => state.setTraceTelemetry);
  const setTraceRoute = useStore((state) => state.setTraceRoute);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // ✅ api.get instead of fetch
        const response = await api.get('/assets/2b760a2b-7d0e-408b-b0e2-588cf5d4884d.json');

        const data = response.data;

        const leavesPointsData = data.map(point => [point.X, point.Y, point.Z, point.name]);

        setLeavesPoints(leavesPointsData);
      } catch (err) {
        console.error('Fetch error:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const route = useMemo(() => leavesPoints.map((point) => new THREE.Vector3(point[0], point[1], point[2])), [leavesPoints]);
  const home = useMemo(() => findGroundHome(route, bounds, points), [bounds, points, route]);
  const navigationRoute = useMemo(() => (route.length > 1 && home ? [home, ...route, home.clone()] : route), [home, route]);
  const cumulative = useMemo(() => {
    const values = [0];
    for (let index = 1; index < navigationRoute.length; index += 1) {
      values.push(values[index - 1] + navigationRoute[index - 1].distanceTo(navigationRoute[index]));
    }
    return values;
  }, [navigationRoute]);
  const totalLength = cumulative.at(-1) || 1;

  useEffect(() => {
    setTraceRoute(navigationRoute.map((point) => point.toArray()));
  }, [navigationRoute, setTraceRoute]);

  useEffect(() => {
    travelledRef.current = 0;
    if (droneRef.current && navigationRoute[0]) droneRef.current.position.copy(navigationRoute[0]);
    if (luminanceRef.current && navigationRoute[0]) luminanceRef.current.position.copy(navigationRoute[0]);
    if (navigationRoute[0]) setTraceTelemetry({ position: navigationRoute[0].toArray(), heading: 0 });
  }, [navigationRoute, resetKey, setTraceTelemetry]);

  useFrame((_, delta) => {
    if (!navigate || status !== 'running' || !droneRef.current || navigationRoute.length < 2) return;
    travelledRef.current = Math.min(totalLength, travelledRef.current + delta * 4.5 * speed);
    let leg = 0;
    while (leg < cumulative.length - 2 && cumulative[leg + 1] < travelledRef.current) leg += 1;
    const start = navigationRoute[leg];
    const end = navigationRoute[leg + 1];
    const legLength = start.distanceTo(end) || 1;
    droneRef.current.position.lerpVectors(start, end, (travelledRef.current - cumulative[leg]) / legLength);
    if (luminanceRef.current) luminanceRef.current.position.copy(droneRef.current.position);
    const direction = end.clone().sub(start);
    droneRef.current.rotation.y = Math.atan2(direction.x, direction.z);
    const exactProgress = travelledRef.current / totalLength;
    setVisualProgress(exactProgress);
    propellerRefs.current.forEach((propeller, index) => {
      if (propeller) propeller.rotation.y += delta * (index % 2 ? -28 : 28);
    });
    updateClockRef.current += delta;
    if (updateClockRef.current >= 0.1 || travelledRef.current >= totalLength) {
      updateClockRef.current = 0;
      setProgress(exactProgress);
      setTraceTelemetry({ position: droneRef.current.position.toArray(), heading: droneRef.current.rotation.y });
    }
    if (travelledRef.current >= totalLength) setStatus('completed');
  });

  if (loading) return <Box scale={[1, 1, 1]}><meshStandardMaterial color='red' /></Box>;
  if (error) return <Box scale={[1, 1, 1]}><meshStandardMaterial color='yellow' /></Box>;
  if (!leavesPoints.length) return <Box scale={[1, 1, 1]}><meshStandardMaterial color='blue' /></Box>;

  return (
    <>
      <Line points={navigationRoute} color={darkMode ? '#3f4d49' : '#394641'} lineWidth={1.15} dashed dashSize={0.18} gapSize={0.12} transparent opacity={0.82} />
      {navigate && home && <group position={home}>
        <Cylinder args={[0.55, 0.72, 0.12, 24]} position={[0, 0.02, 0]}>
          <meshBasicMaterial color="#f2a238" />
        </Cylinder>
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.82, 0.07, 8, 28]} />
          <meshBasicMaterial color="#ffbd59" />
        </mesh>
        <Html center distanceFactor={16} style={{ pointerEvents: 'none', transform: 'translateY(-20px)' }}>
          <div style={{ padding: '2px 6px', background: '#f2a238', color: '#171717', font: '700 10px Manrope, sans-serif' }}>HOME</div>
        </Html>
      </group>}
      {leavesPoints.map((pos, index) => (
        <Box
          key={index}
          position={[pos[0], pos[1], pos[2]]}
          args={[0.18, 0.18, 0.18]}
        >
          <meshStandardMaterial color={darkMode ? '#b9d7ce' : '#284f46'} />
          <Html center distanceFactor={14} style={{ pointerEvents: 'none', transform: 'translate(12px, -14px)' }}>
            <div style={{ whiteSpace: 'nowrap', padding: '2px 5px', borderRadius: 2, background: darkMode ? 'rgba(18,25,22,.88)' : 'rgba(255,255,255,.9)', color: darkMode ? '#dce9e5' : '#26332f', border: `1px solid ${darkMode ? '#52645e' : '#aab8b3'}`, font: '600 10px Manrope, sans-serif' }}>
              #{index + 1}{pos[3] ? ` · ${pos[3]}` : ''}
            </div>
          </Html>
        </Box>
      ))}
      {navigate && <group ref={luminanceRef}>
        {[0, 1, 2].map((layer) => (
          <Cone key={layer} args={[7.8 + layer * 0.65, 6, 32, 1, true]} position={[0, -3, 0]}>
            <meshBasicMaterial
              color={darkMode ? '#9cddd0' : '#397f70'}
              transparent
              opacity={0.075 - layer * 0.016}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </Cone>
        ))}
      </group>}
      {navigate && bounds && <Mavic3M droneRef={droneRef} propellerRefs={propellerRefs} displayScale={Math.max(1.5, Math.min(2.7, (bounds.max[0] - bounds.min[0]) / 38))} darkMode={darkMode} showCameraBeam={false} />}
    </>
  );
}
