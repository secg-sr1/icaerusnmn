import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Cylinder, Edges, Html, Line, Sphere } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store/useStore';

const GPS_MISSION = [
  [41.2887760924479, 1.711976240554365, 4, 0],
  [41.28877549872794, 1.7120762293674605, 2, 1],
  [41.28874862031301, 1.7120902837034848, 4, 0],
  [41.288745847156456, 1.711973643542758, 2, 1],
  [41.28872752068508, 1.7119682306041502, 4, 0],
  [41.28872517177495, 1.7120930309088325, 2, 1],
  [41.288745, 1.7119796666666667, 4, 0],
];

function fitMissionToBounds(bounds, points) {
  const lat0 = GPS_MISSION.reduce((sum, point) => sum + point[0], 0) / GPS_MISSION.length;
  const raw = GPS_MISSION.map(([lat, lon, altitude, capture]) => ({
    x: lon * Math.cos(THREE.MathUtils.degToRad(lat0)),
    z: lat,
    altitude,
    capture: capture === 1,
  }));
  const xs = raw.map((point) => point.x);
  const zs = raw.map((point) => point.z);
  const minRawX = Math.min(...xs);
  const maxRawX = Math.max(...xs);
  const minRawZ = Math.min(...zs);
  const maxRawZ = Math.max(...zs);
  const [minX, , minZ] = bounds.min;
  const [maxX, maxY, maxZ] = bounds.max;
  const width = maxX - minX;
  const depth = maxZ - minZ;

  return raw.map((point, index) => {
    const nx = (point.x - minRawX) / Math.max(maxRawX - minRawX, Number.EPSILON);
    const nz = (point.z - minRawZ) / Math.max(maxRawZ - minRawZ, Number.EPSILON);
    const targetX = minX + width * (0.18 + nx * 0.64);
    const targetZ = minZ + depth * (0.28 + nz * 0.44);
    let nearest = [targetX, maxY, targetZ];
    let nearestDistance = Infinity;
    for (let pointIndex = 0; pointIndex < points.length; pointIndex += 900) {
      const dx = points[pointIndex] - targetX;
      const dz = points[pointIndex + 2] - targetZ;
      const distance = dx * dx + dz * dz;
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = [points[pointIndex], points[pointIndex + 1], points[pointIndex + 2]];
      }
    }
    return {
      id: index + 1,
      capture: point.capture,
      altitude: point.altitude,
      position: new THREE.Vector3(nearest[0], nearest[1] + point.altitude, nearest[2]),
    };
  });
}

function findHomePosition(bounds, points) {
  const centerAcross = ((bounds.min[0] + bounds.min[2]) + (bounds.max[0] + bounds.max[2])) / 2;
  const acrossTolerance = ((bounds.max[0] - bounds.min[0]) + (bounds.max[2] - bounds.min[2])) * 0.18;
  let home = null;
  let bestTowardCamera = -Infinity;

  // With the default camera, x + z is the horizontal screen axis and x - z
  // points toward the lower edge of the parcel.
  for (let index = 0; index < points.length; index += 300) {
    const x = points[index];
    const y = points[index + 1];
    const z = points[index + 2];
    if (Math.abs((x + z) - centerAcross) > acrossTolerance) continue;
    const towardCamera = x - z;
    if (towardCamera > bestTowardCamera) {
      bestTowardCamera = towardCamera;
      home = new THREE.Vector3(x, y + 0.45, z);
    }
  }

  return home || new THREE.Vector3(bounds.max[0], bounds.max[1] + 0.45, bounds.min[2]);
}

export function Mavic3M({ droneRef, propellerRefs, displayScale, darkMode, showCameraBeam = true }) {
  const body = '#2b2b2b';
  const stroke = darkMode ? '#8a8a8a' : '#666666';
  const arms = [
    [-0.9, 0, 0.62, -0.58], [0.9, 0, 0.62, 0.58],
    [-0.9, 0, -0.62, 0.58], [0.9, 0, -0.62, -0.58],
  ];

  return (
    <group ref={droneRef} scale={displayScale}>
      <Box args={[1.7, 0.42, 0.78]}><meshStandardMaterial color={body} roughness={0.75} /><Edges color={stroke} threshold={12} /></Box>
      <Box args={[0.9, 0.28, 0.72]} position={[0, 0.16, 0.2]}><meshStandardMaterial color={body} /><Edges color={stroke} threshold={12} /></Box>
      <Box args={[0.45, 0.18, 0.34]} position={[0, 0.34, -0.08]}><meshStandardMaterial color={body} /><Edges color={stroke} threshold={12} /></Box>
      {arms.map(([x, y, z, rotation], index) => (
        <group key={index}>
          <Box args={[1.35, 0.12, 0.15]} position={[x * 0.55, y, z * 0.55]} rotation={[0, rotation, 0]}>
            <meshStandardMaterial color={body} /><Edges color={stroke} threshold={12} />
          </Box>
          <Cylinder args={[0.18, 0.18, 0.16, 16]} position={[x, 0.04, z]}>
            <meshStandardMaterial color={body} /><Edges color={stroke} threshold={12} />
          </Cylinder>
          <group ref={(node) => { propellerRefs.current[index] = node; }} position={[x, 0.15, z]}>
            <Box args={[1.15, 0.025, 0.07]}><meshStandardMaterial color={body} transparent opacity={0.9} /><Edges color={stroke} threshold={12} /></Box>
          </group>
        </group>
      ))}
      <Sphere args={[0.25, 16, 10]} position={[0, -0.26, 0.48]}>
        <meshStandardMaterial color={body} /><Edges color={stroke} threshold={12} />
      </Sphere>
      <Cylinder args={[0.11, 0.11, 0.15, 14]} position={[0, -0.42, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color={body} /><Edges color={stroke} threshold={12} />
      </Cylinder>
      {showCameraBeam && <mesh position={[0, -0.48, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.22, 1.1, 24, 1, true]} />
        <meshBasicMaterial color="#4fb9ad" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>}
    </group>
  );
}

export default function DroneSimulator({ bounds, points, darkMode }) {
  const status = useStore((state) => state.simulatorStatus);
  const playbackSpeed = useStore((state) => state.simulatorSpeed);
  const sensor = useStore((state) => state.simulatorSensor);
  const resetKey = useStore((state) => state.simulatorResetKey);
  const setStatus = useStore((state) => state.setSimulatorStatus);
  const setTelemetry = useStore((state) => state.setSimulatorTelemetry);
  const setSimulatorCapture = useStore((state) => state.setSimulatorCapture);
  const mission = useMemo(() => fitMissionToBounds(bounds, points), [bounds, points]);
  const home = useMemo(() => findHomePosition(bounds, points), [bounds, points]);
  const route = useMemo(() => [
    { id: 'home-out', capture: false, altitude: 0, position: home.clone() },
    ...mission,
    { id: 'home-in', capture: false, altitude: 0, position: home.clone() },
  ], [home, mission]);
  const displayScale = useMemo(() => Math.max(1.8, Math.min(3.4, (bounds.max[0] - bounds.min[0]) / 32)), [bounds]);
  const droneRef = useRef();
  const propellerRefs = useRef([]);
  const legRef = useRef(0);
  const legDistanceRef = useRef(0);
  const totalDistanceRef = useRef(0);
  const batteryRef = useRef(100);
  const lastCaptureRef = useRef(0);
  const captureCountRef = useRef(0);
  const telemetryClockRef = useRef(0);
  const captureTimeoutRef = useRef();
  const [captures, setCaptures] = useState([]);
  const [activeLeg, setActiveLeg] = useState(0);
  const [capturePulse, setCapturePulse] = useState(null);

  useEffect(() => {
    legRef.current = 0;
    legDistanceRef.current = 0;
    totalDistanceRef.current = 0;
    batteryRef.current = 100;
    lastCaptureRef.current = 0;
    captureCountRef.current = 0;
    setCaptures([]);
    setCapturePulse(null);
    setSimulatorCapture(null);
    setActiveLeg(0);
    if (droneRef.current) droneRef.current.position.copy(route[0].position);
    setTelemetry({ waypoint: 0, altitude: 0, speed: 0, battery: 100, distance: 0, photos: 0, positioning: 'RTK fixed', position: route[0].position.toArray(), heading: 0 });
    return () => window.clearTimeout(captureTimeoutRef.current);
  }, [resetKey, route, setSimulatorCapture, setTelemetry]);

  useFrame((_, delta) => {
    propellerRefs.current.forEach((propeller, index) => {
      if (propeller && (status === 'running' || status === 'returning')) propeller.rotation.y += delta * (index % 2 ? -28 : 28);
    });
    if (!droneRef.current || !['running', 'returning'].includes(status)) return;

    const legIndex = legRef.current;
    if (legIndex >= route.length - 1) {
      setStatus('completed');
      return;
    }
    const start = route[legIndex];
    const end = route[legIndex + 1];
    const legLength = start.position.distanceTo(end.position);
    const missionSpeed = 3.5;
    const step = missionSpeed * playbackSpeed * Math.min(delta, 0.05);
    legDistanceRef.current = Math.min(legLength, legDistanceRef.current + step);
    totalDistanceRef.current += step;
    const progress = legLength ? legDistanceRef.current / legLength : 1;
    droneRef.current.position.lerpVectors(start.position, end.position, progress);
    const direction = end.position.clone().sub(start.position);
    droneRef.current.rotation.y = Math.atan2(direction.x, direction.z);

    if (end.capture && legDistanceRef.current - lastCaptureRef.current >= 1) {
      lastCaptureRef.current += 1;
      const capturePosition = droneRef.current.position.clone();
      const captureId = `${legIndex}-${lastCaptureRef.current}-${sensor}`;
      captureCountRef.current += 1;
      const nextPhoto = captureCountRef.current;
      setCaptures((previous) => [...previous, { position: capturePosition, sensor, id: captureId }]);
      setCapturePulse({ position: capturePosition, id: captureId });
      setSimulatorCapture({ id: captureId, sensor, photo: nextPhoto });
      window.clearTimeout(captureTimeoutRef.current);
      captureTimeoutRef.current = window.setTimeout(() => setSimulatorCapture(null), 850);
    }

    batteryRef.current = Math.max(0, 100 - (totalDistanceRef.current / (15 * 43 * 60)) * 100);
    if (batteryRef.current <= 25 && legIndex < route.length - 2) {
      legRef.current = route.length - 2;
      legDistanceRef.current = 0;
      lastCaptureRef.current = 0;
      setStatus('returning');
    }

    if (progress >= 1) {
      legRef.current += 1;
      setActiveLeg(legRef.current);
      legDistanceRef.current = 0;
      lastCaptureRef.current = 0;
      if (legRef.current >= route.length - 1) setStatus('completed');
    }

    telemetryClockRef.current += delta;
    if (telemetryClockRef.current >= 0.1) {
      telemetryClockRef.current = 0;
      setTelemetry({
        waypoint: Math.max(0, Math.min(7, legRef.current + 1)),
        altitude: THREE.MathUtils.lerp(start.altitude, end.altitude, progress),
        speed: missionSpeed,
        battery: batteryRef.current,
        distance: totalDistanceRef.current,
        photos: captureCountRef.current,
        positioning: 'RTK fixed',
        position: droneRef.current.position.toArray(),
        heading: droneRef.current.rotation.y,
      });
    }
  });

  const routeColor = darkMode ? '#50b8a7' : '#355e55';
  const activeColor = darkMode ? '#70e3bb' : '#087a54';
  return (
    <group>
      <Line points={route.map((point) => point.position)} color={routeColor} lineWidth={2} dashed dashSize={0.55} gapSize={0.22} transparent opacity={0.92} />
      {activeLeg < route.length - 1 && <Line points={[route[activeLeg].position, route[activeLeg + 1].position]} color={activeColor} lineWidth={4} />}
      {mission.map((waypoint) => (
        <Sphere key={waypoint.id} args={[0.22, 12, 8]} position={waypoint.position}>
          <meshBasicMaterial color={waypoint.capture ? activeColor : routeColor} />
        </Sphere>
      ))}
      <group position={home}>
        <Cylinder args={[0.75, 1, 0.18, 24]} position={[0, 0.03, 0]}>
          <meshBasicMaterial color="#f39a1e" />
        </Cylinder>
        <Sphere args={[0.42, 16, 10]} position={[0, 0.46, 0]}><meshBasicMaterial color="#ffad2f" /></Sphere>
        <Cylinder args={[0.06, 0.06, 2.4, 10]} position={[0, 1.2, 0]}><meshBasicMaterial color="#ffad2f" /></Cylinder>
        <Sphere args={[0.2, 14, 10]} position={[0, 2.42, 0]}><meshBasicMaterial color="#ffcf70" /></Sphere>
        <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.3, 0.1, 10, 32]} />
          <meshBasicMaterial color="#ffad2f" />
        </mesh>
        <Html position={[0, 2.9, 0]} center distanceFactor={16} style={{ pointerEvents: 'none' }}>
          <div style={{ background: darkMode ? '#111915' : '#fff', color: darkMode ? '#fff' : '#17221d', padding: '3px 7px', font: '600 11px Manrope, sans-serif', whiteSpace: 'nowrap', boxShadow: '0 1px 5px rgba(0,0,0,.25)' }}>HOME · launch / return</div>
        </Html>
      </group>
      {captures.map((capture) => (
        <group key={capture.id} position={capture.position}>
          <Sphere args={[0.11, 10, 8]} position={[0, -1.15, 0]}>
            <meshBasicMaterial color={activeColor} />
          </Sphere>
          <Line points={[[0, -0.3, 0], [0, -1.15, 0]]} color={activeColor} lineWidth={2} transparent opacity={0.72} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.8, 0]}>
            <ringGeometry args={[0.14, 0.34, 16]} />
            <meshBasicMaterial color={activeColor} transparent opacity={0.95} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {capturePulse && (
        <group key={capturePulse.id} position={capturePulse.position}>
          <Sphere args={[0.42, 16, 10]}><meshBasicMaterial color="#ffffff" transparent opacity={0.9} /></Sphere>
          <Line points={[[0, -0.2, 0], [0, -2.2, 0]]} color={activeColor} lineWidth={4} />
          <Html position={[0.8, 0.5, 0]} center distanceFactor={18} style={{ pointerEvents: 'none' }}>
            <div style={{ background: activeColor, color: '#fff', padding: '3px 7px', font: '600 11px Manrope, sans-serif', whiteSpace: 'nowrap' }}>PHOTO · {sensor}</div>
          </Html>
        </group>
      )}
      <Mavic3M droneRef={droneRef} propellerRefs={propellerRefs} displayScale={displayScale} darkMode={darkMode} />
    </group>
  );
}
