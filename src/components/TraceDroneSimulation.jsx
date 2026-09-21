import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cone, Html, Line, Sphere } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Mavic3M } from './DroneSimulator';
import { useStore } from '../store/useStore';

function nearestSurface(points, targetX, targetZ) {
  let nearest = null;
  let distance = Infinity;
  for (let index = 0; index < points.length; index += 600) {
    const dx = points[index] - targetX;
    const dz = points[index + 2] - targetZ;
    const nextDistance = dx * dx + dz * dz;
    if (nextDistance < distance) {
      distance = nextDistance;
      nearest = new THREE.Vector3(points[index], points[index + 1], points[index + 2]);
    }
  }
  return nearest;
}

function buildParcelSegments(bounds, points) {
  const [minX, minY, minZ] = bounds.min;
  const [maxX, , maxZ] = bounds.max;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const rowCount = Math.max(14, Math.min(26, Math.round(spanZ / 4.2)));
  const xBins = 120;
  const counts = new Uint16Array(rowCount * xBins);
  const surface = new Float32Array(rowCount * xBins);
  surface.fill(-Infinity);

  for (let index = 0; index < points.length; index += 12) {
    const xBin = Math.max(0, Math.min(xBins - 1, Math.floor(((points[index] - minX) / spanX) * xBins)));
    const zBin = Math.max(0, Math.min(rowCount - 1, Math.floor(((points[index + 2] - minZ) / spanZ) * rowCount)));
    const cell = zBin * xBins + xBin;
    counts[cell] = Math.min(65535, counts[cell] + 1);
    if (points[index + 1] > surface[cell]) surface[cell] = points[index + 1];
  }

  return Array.from({ length: rowCount }, (_, zBin) => {
    const z = minZ + ((zBin + 0.5) / rowCount) * spanZ;
    const active = Array.from({ length: xBins }, (_, xBin) => counts[zBin * xBins + xBin] >= 3);
    for (let xBin = 1; xBin < xBins - 1; xBin += 1) {
      if (!active[xBin] && active[xBin - 1] && active[xBin + 1]) active[xBin] = true;
    }
    const segments = [];
    let start = -1;
    for (let xBin = 0; xBin <= xBins; xBin += 1) {
      const occupied = xBin < xBins && active[xBin];
      if (occupied && start < 0) start = xBin;
      if (!occupied && start >= 0) {
        const end = xBin - 1;
        if (end - start >= 2) {
          const segment = [];
          for (let bin = start; bin <= end; bin += 1) {
            const cellSurface = surface[zBin * xBins + bin];
            segment.push(new THREE.Vector3(
              minX + ((bin + 0.5) / xBins) * spanX,
              Number.isFinite(cellSurface) ? cellSurface + 0.08 : minY + 0.2,
              z,
            ));
          }
          segments.push(segment);
        }
        start = -1;
      }
    }
    return segments;
  }).flat();
}

function buildSafeFlightRoute(bounds, points, segments) {
  if (!segments.length) return [];
  const [minX, minY, minZ] = bounds.min;
  const [maxX, , maxZ] = bounds.max;
  const columns = 96;
  const rows = 48;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const counts = new Uint16Array(columns * rows);
  const heights = new Float32Array(columns * rows);
  heights.fill(-Infinity);
  for (let index = 0; index < points.length; index += 12) {
    const column = Math.max(0, Math.min(columns - 1, Math.floor(((points[index] - minX) / spanX) * columns)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(((points[index + 2] - minZ) / spanZ) * rows)));
    const cell = row * columns + column;
    counts[cell] += 1;
    heights[cell] = Math.max(heights[cell], points[index + 1]);
  }
  const occupied = new Uint8Array(columns * rows);
  counts.forEach((count, cell) => { if (count >= 2) occupied[cell] = 1; });
  const toCell = (point) => {
    const column = Math.max(0, Math.min(columns - 1, Math.floor(((point.x - minX) / spanX) * columns)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(((point.z - minZ) / spanZ) * rows)));
    return row * columns + column;
  };
  const toPoint = (cell) => {
    const column = cell % columns;
    const row = Math.floor(cell / columns);
    return new THREE.Vector3(
      minX + ((column + 0.5) / columns) * spanX,
      (Number.isFinite(heights[cell]) ? heights[cell] : minY) + 2.2,
      minZ + ((row + 0.5) / rows) * spanZ,
    );
  };
  const connect = (from, to) => {
    const start = toCell(from);
    const goal = toCell(to);
    const queue = [start];
    const previous = new Int32Array(columns * rows);
    previous.fill(-1);
    previous[start] = start;
    for (let cursor = 0; cursor < queue.length && previous[goal] < 0; cursor += 1) {
      const cell = queue[cursor];
      const column = cell % columns;
      const row = Math.floor(cell / columns);
      const neighbors = [cell - 1, cell + 1, cell - columns, cell + columns];
      neighbors.forEach((next, direction) => {
        if (next < 0 || next >= occupied.length || previous[next] >= 0 || !occupied[next]) return;
        if (direction === 0 && column === 0) return;
        if (direction === 1 && column === columns - 1) return;
        if (direction === 2 && row === 0) return;
        if (direction === 3 && row === rows - 1) return;
        previous[next] = cell;
        queue.push(next);
      });
    }
    if (previous[goal] < 0) return [];
    const cells = [];
    for (let cell = goal; cell !== start; cell = previous[cell]) cells.push(cell);
    return cells.reverse().map(toPoint);
  };

  const flight = [];
  let direction = 0;
  segments.forEach((segment) => {
    const elevated = [segment[0], segment.at(-1)].map((point) => point.clone().add(new THREE.Vector3(0, 2.2, 0)));
    if (direction % 2) elevated.reverse();
    if (flight.length) flight.push(...connect(flight.at(-1), elevated[0]));
    flight.push(...elevated);
    direction += 1;
  });
  if (flight.length > 1) flight.push(...connect(flight.at(-1), flight[0]));
  return flight;
}

export default function TraceDroneSimulation({ bounds, points, darkMode, variant = 'trace' }) {
  const droneRef = useRef();
  const propellerRefs = useRef([]);
  const luminanceRef = useRef();
  const progressRef = useRef(0);
  const pathVisualClockRef = useRef(0);
  const pathStatus = useStore((state) => state.pathGeneratorStatus);
  const pathSpeed = useStore((state) => state.pathGeneratorSpeed);
  const resetKey = useStore((state) => state.pathGeneratorResetKey);
  const traceStatus = useStore((state) => state.traceStatus);
  const traceSpeed = useStore((state) => state.traceSpeed);
  const traceResetKey = useStore((state) => state.traceResetKey);
  const setTraceStatus = useStore((state) => state.setTraceStatus);
  const setTraceProgress = useStore((state) => state.setTraceProgress);
  const setTraceVisualProgress = useStore((state) => state.setTraceVisualProgress);
  const setTraceTelemetry = useStore((state) => state.setTraceTelemetry);
  const setPathStatus = useStore((state) => state.setPathGeneratorStatus);
  const setPathTelemetry = useStore((state) => state.setPathGeneratorTelemetry);
  const setPathRoute = useStore((state) => state.setPathGeneratorRoute);
  const progressClockRef = useRef(0);
  const [activeLeg, setActiveLeg] = useState(0);
  const [flownPath, setFlownPath] = useState([]);
  const parcelSegments = useMemo(() => buildParcelSegments(bounds, points), [bounds, points]);
  const route = useMemo(() => {
    if (variant === 'path') {
      return buildSafeFlightRoute(bounds, points, parcelSegments);
    }
    const [minX, , minZ] = bounds.min;
    const [maxX, , maxZ] = bounds.max;
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const rows = 11;
    return Array.from({ length: rows }, (_, row) => {
      const z = minZ + depth * (0.14 + (row / (rows - 1)) * 0.72);
      const leftX = minX + width * 0.18;
      const rightX = maxX - width * 0.18;
      const createPoint = (x) => {
        const surface = nearestSurface(points, x, z);
        return surface ? surface.add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(x, bounds.max[1] + 6, z);
      };
      const left = createPoint(leftX);
      const right = createPoint(rightX);
      return row % 2 ? [right, left] : [left, right];
    }).flat();
  }, [bounds, parcelSegments, points, variant]);
  const home = useMemo(() => {
    const first = parcelSegments[0]?.[0];
    return first ? first.clone().add(new THREE.Vector3(0, 0.12, 0)) : route[0]?.clone();
  }, [parcelSegments, route]);
  const navigationRoute = useMemo(
    () => (variant === 'trace'
      ? [...route, route[0].clone()]
      : home ? [home, ...route, home.clone()] : route),
    [home, route, variant],
  );

  const cumulative = useMemo(() => {
    const values = [0];
    for (let index = 1; index < navigationRoute.length; index += 1) values.push(values[index - 1] + navigationRoute[index - 1].distanceTo(navigationRoute[index]));
    return values;
  }, [navigationRoute]);
  const totalLength = cumulative.at(-1) || 1;
  const displayScale = Math.max(1.5, Math.min(2.7, (bounds.max[0] - bounds.min[0]) / 38));

  useEffect(() => {
    progressRef.current = 0;
    setActiveLeg(0);
    if (droneRef.current) droneRef.current.position.copy(navigationRoute[0]);
    if (luminanceRef.current) luminanceRef.current.position.copy(navigationRoute[0]);
    setFlownPath([navigationRoute[0], navigationRoute[0]]);
    if (variant === 'trace') setTraceTelemetry({ position: navigationRoute[0].toArray(), heading: 0 });
    if (variant === 'path') {
      setPathTelemetry({ position: navigationRoute[0].toArray(), heading: 0, progress: 0 });
      setPathRoute(navigationRoute.map((point) => point.toArray()));
    }
  }, [navigationRoute, resetKey, setPathRoute, setPathTelemetry, setTraceTelemetry, traceResetKey, variant]);

  useFrame((_, delta) => {
    if (!droneRef.current) return;
    if (variant === 'path' && pathStatus !== 'running') return;
    if (variant === 'trace' && traceStatus !== 'running') return;
    const nextProgress = progressRef.current + delta * 4.5 * (variant === 'path' ? pathSpeed : traceSpeed);
    if (nextProgress >= totalLength) {
      progressRef.current = totalLength;
      if (variant === 'trace') {
        setTraceProgress(1);
        setTraceStatus('completed');
      } else {
        setPathStatus('completed');
      }
    } else {
      progressRef.current = nextProgress;
    }
    let leg = 0;
    while (leg < cumulative.length - 2 && cumulative[leg + 1] < progressRef.current) leg += 1;
    if (leg !== activeLeg) setActiveLeg(leg);
    const start = navigationRoute[leg];
    const end = navigationRoute[leg + 1];
    const legLength = start.distanceTo(end) || 1;
    const progress = (progressRef.current - cumulative[leg]) / legLength;
    droneRef.current.position.lerpVectors(start, end, progress);
    const direction = end.clone().sub(start);
    droneRef.current.rotation.y = Math.atan2(direction.x, direction.z);
    const exactProgress = Math.min(1, progressRef.current / totalLength);
    if (variant === 'trace') setTraceVisualProgress(exactProgress);
    if (variant === 'path') {
      pathVisualClockRef.current += delta;
      if (pathVisualClockRef.current >= 0.04 || exactProgress >= 1) {
        pathVisualClockRef.current = 0;
        setFlownPath([...navigationRoute.slice(0, leg + 1), droneRef.current.position.clone()]);
      }
    }
    if (luminanceRef.current) luminanceRef.current.position.copy(droneRef.current.position);
    propellerRefs.current.forEach((propeller, index) => {
      if (propeller) propeller.rotation.y += delta * (index % 2 ? -28 : 28);
    });
    if (variant === 'trace') {
      progressClockRef.current += delta;
      if (progressClockRef.current >= 0.1) {
        progressClockRef.current = 0;
        setTraceProgress(exactProgress);
        setTraceTelemetry({ position: droneRef.current.position.toArray(), heading: droneRef.current.rotation.y });
      }
    } else {
      progressClockRef.current += delta;
      if (progressClockRef.current >= 0.08) {
        progressClockRef.current = 0;
        setPathTelemetry({ position: droneRef.current.position.toArray(), heading: droneRef.current.rotation.y, progress: exactProgress });
      }
    }
  });

  const pathColor = darkMode ? '#78dbc0' : '#126c55';
  const luminanceColor = darkMode ? '#9cddd0' : '#397f70';

  return (
    <group>
      {variant === 'path'
        ? parcelSegments.map((segment, index) => <Line key={`parcel-path-${index}`} points={segment} color={pathColor} lineWidth={2.2} transparent opacity={0.92} />)
        : <Line points={navigationRoute} color={darkMode ? '#91a29b' : '#56625d'} lineWidth={1.2} dashed dashSize={0.25} gapSize={0.18} transparent opacity={0.86} />}
      {variant === 'path' && flownPath.length > 1 && <Line points={flownPath} color="#f2a93b" lineWidth={3.5} />}
      {variant === 'path' && <>
        <Sphere position={home} args={[0.48, 14, 10]}><meshBasicMaterial color="#35a76f" /></Sphere>
        <Html position={home} center distanceFactor={18} style={{ pointerEvents: 'none', transform: 'translateY(-22px)' }}><div style={{ padding: '2px 6px', background: '#35a76f', color: '#fff', font: '600 10px Manrope, sans-serif' }}>HOME · START / LAND</div></Html>
      </>}
      {variant === 'trace' && <group ref={luminanceRef}>
        {[0, 1, 2].map((layer) => (
          <Cone key={layer} args={[7.8 + layer * 0.65, 6, 32, 1, true]} position={[0, -3, 0]}>
            <meshBasicMaterial
              color={luminanceColor}
              transparent
              opacity={0.075 - layer * 0.016}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </Cone>
        ))}
      </group>}
      <Mavic3M droneRef={droneRef} propellerRefs={propellerRefs} displayScale={displayScale} darkMode={darkMode} showCameraBeam={variant !== 'trace'} />
    </group>
  );
}
