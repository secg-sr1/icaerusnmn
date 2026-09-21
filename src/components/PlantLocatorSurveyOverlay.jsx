import React, { useEffect, useMemo } from 'react';
import { Box, Cone, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../store/useStore';
import { getKPIData } from '../utils/kpiUtils';

export default function PlantLocatorSurveyOverlay({ bounds, points, mode = 'locator', showCameras = true, showTrace = true, showPlantMarkers = true }) {
  const darkMode = useStore(state => state.darkMode);
  const setAnalysisSummary = useStore(state => state.setPlantAnalysisSummary);
  const selectedDate = useStore(state => state.dateChange);
  const inspectionTarget = useStore(state => state.inspectionRouteTarget);
  const setInspectionStats = useStore(state => state.setInspectionRouteStats);
  const rowColor = darkMode ? '#b9bfbb' : '#303532';

  const survey = useMemo(() => {
    const [minX, minY, minZ] = bounds.min;
    const [maxX, , maxZ] = bounds.max;
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;
    const rowCount = Math.max(10, Math.min(22, Math.round(spanZ / 5.5)));
    const xBins = 120;
    const counts = new Uint16Array(rowCount * xBins);
    const surface = new Float32Array(rowCount * xBins);
    const mask = new Uint8Array(rowCount * xBins);
    surface.fill(-Infinity);

    // Build a parcel mask and local canopy surface from the point cloud. A
    // light sampling stride keeps this inexpensive even for multi-million
    // point assets while preserving the parcel outline and internal gaps.
    for (let index = 0; index < points.length; index += 12) {
      const x = points[index];
      const y = points[index + 1];
      const z = points[index + 2];
      const xBin = Math.max(0, Math.min(xBins - 1, Math.floor(((x - minX) / spanX) * xBins)));
      const zBin = Math.max(0, Math.min(rowCount - 1, Math.floor(((z - minZ) / spanZ) * rowCount)));
      const cell = zBin * xBins + xBin;
      counts[cell] = Math.min(65535, counts[cell] + 1);
      if (y > surface[cell]) surface[cell] = y;
    }

    const rows = Array.from({ length: rowCount }, (_, zBin) => {
      const z = minZ + ((zBin + 0.5) / rowCount) * spanZ;
      const active = Array.from({ length: xBins }, (_, xBin) => counts[zBin * xBins + xBin] >= 3);

      // Close one-bin sampling gaps without bridging genuine parcel voids.
      for (let xBin = 1; xBin < xBins - 1; xBin += 1) {
        if (!active[xBin] && active[xBin - 1] && active[xBin + 1]) active[xBin] = true;
      }
      active.forEach((occupied, xBin) => { if (occupied) mask[zBin * xBins + xBin] = 1; });

      const segments = [];
      let start = -1;
      for (let xBin = 0; xBin <= xBins; xBin += 1) {
        const occupied = xBin < xBins && active[xBin];
        if (occupied && start < 0) start = xBin;
        if (!occupied && start >= 0) {
          const end = xBin - 1;
          if (end - start >= 2) {
            const segmentPoints = [];
            for (let bin = start; bin <= end; bin += 1) {
              const x = minX + ((bin + 0.5) / xBins) * spanX;
              const cellSurface = surface[zBin * xBins + bin];
              const y = Number.isFinite(cellSurface) ? cellSurface - 0.08 : minY + 0.2;
              segmentPoints.push([x, y, z]);
            }
            segments.push({ start, end, points: segmentPoints });
          }
          start = -1;
        }
      }
      return { z, zBin, segments };
    });

    // Remove the uppermost parcel row (highest Z in the default model view).
    const visibleRows = rows.filter(row => row.segments.length > 0).slice(0, -1);
    const cameraSpacing = 3.1;

    // Place cameras directly along every red parcel segment at a consistent
    // world-space interval. There are no cross-parcel camera columns.
    const cameras = visibleRows.flatMap((row, rowIndex) => row.segments.flatMap((segment, segmentIndex) => {
      const segmentLength = segment.points.at(-1)[0] - segment.points[0][0];
      const coneCount = Math.max(2, Math.floor(segmentLength / cameraSpacing) + 2);
      return Array.from({ length: coneCount }, (_, coneIndex) => {
        const progress = (coneIndex + 0.5) / coneCount;
        const pointIndex = Math.min(
          segment.points.length - 1,
          Math.floor(progress * segment.points.length),
        );
        const [x, localSurfaceY] = segment.points[pointIndex];
        return {
          id: `${rowIndex}-${segmentIndex}-${coneIndex}`,
          position: [x, localSurfaceY + 1.15, row.z],
        };
      });
    }));

    const kpis = getKPIData(selectedDate);
    const total = cameras.length;
    const unhealthyCount = Math.round(total * (100 - (kpis?.healthiness.value ?? 65)) / 100);
    const riskCount = Math.round(total * (kpis?.riskDisease.value ?? 35) / 100);
    const diseaseCount = Math.min(total, kpis?.diseases.value ?? 0);
    let diseaseClassIndex = 0;
    const distributed = (index, count) => Math.floor(((index + 1) * count) / total) > Math.floor((index * count) / total);
    const camerasWithHealth = cameras.map((camera, index) => {
      if (mode === 'risk') return { ...camera, status: distributed(index, riskCount) ? 'risk' : 'healthy' };
      if (mode === 'diseases') {
        if (!distributed(index, diseaseCount)) return { ...camera, status: 'healthy' };
        const status = diseaseClassIndex % 2 === 0 ? 'low-iron' : 'mildew';
        diseaseClassIndex += 1;
        return { ...camera, status };
      }
      return { ...camera, status: distributed(index, unhealthyCount) ? 'diseased' : 'healthy' };
    });

    return { rows: visibleRows, cameras: camerasWithHealth, mask, surface, rowCount, xBins, minX, minY, minZ, spanX, spanZ };
  }, [bounds, mode, points, selectedDate]);

  useEffect(() => {
    const summary = survey.cameras.reduce((result, camera) => {
      result[camera.status] = (result[camera.status] || 0) + 1;
      return result;
    }, { total: survey.cameras.length, rows: survey.rows.length, healthy: 0, diseased: 0, risk: 0, 'low-iron': 0, mildew: 0 });
    setAnalysisSummary(summary);
  }, [setAnalysisSummary, survey]);

  const inspectionRoutes = useMemo(() => {
    if (!inspectionTarget) return [];
    const statuses = inspectionTarget === 'both'
      ? mode === 'diseases' ? ['low-iron', 'mildew'] : mode === 'risk' ? ['healthy', 'risk'] : ['healthy', 'diseased']
      : [inspectionTarget];
    const toCell = (point) => {
      const xBin = Math.max(0, Math.min(survey.xBins - 1, Math.floor(((point[0] - survey.minX) / survey.spanX) * survey.xBins)));
      const zBin = Math.max(0, Math.min(survey.rowCount - 1, Math.floor(((point[2] - survey.minZ) / survey.spanZ) * survey.rowCount)));
      return zBin * survey.xBins + xBin;
    };
    const toPoint = (cell) => {
      const xBin = cell % survey.xBins;
      const zBin = Math.floor(cell / survey.xBins);
      return [survey.minX + ((xBin + 0.5) / survey.xBins) * survey.spanX, (Number.isFinite(survey.surface[cell]) ? survey.surface[cell] : survey.minY) + 1.77, survey.minZ + ((zBin + 0.5) / survey.rowCount) * survey.spanZ];
    };
    const connect = (startPoint, endPoint) => {
      const start = toCell(startPoint);
      const goal = toCell(endPoint);
      const queue = [start];
      const previous = new Int32Array(survey.mask.length);
      previous.fill(-1);
      previous[start] = start;
      for (let cursor = 0; cursor < queue.length && previous[goal] < 0; cursor += 1) {
        const cell = queue[cursor];
        const xBin = cell % survey.xBins;
        const zBin = Math.floor(cell / survey.xBins);
        [cell - 1, cell + 1, cell - survey.xBins, cell + survey.xBins].forEach((next, direction) => {
          if (next < 0 || next >= survey.mask.length || previous[next] >= 0 || !survey.mask[next]) return;
          if ((direction === 0 && xBin === 0) || (direction === 1 && xBin === survey.xBins - 1) || (direction === 2 && zBin === 0) || (direction === 3 && zBin === survey.rowCount - 1)) return;
          previous[next] = cell;
          queue.push(next);
        });
      }
      if (previous[goal] < 0) return [];
      const cells = [];
      for (let cell = goal; cell !== start; cell = previous[cell]) cells.push(cell);
      return cells.reverse().map(toPoint);
    };
    return statuses.map((status) => {
    const byRow = new Map();
      survey.cameras.filter((camera) => camera.status === status).forEach((camera) => {
      const row = Number(camera.id.split('-')[0]);
      if (!byRow.has(row)) byRow.set(row, []);
      byRow.get(row).push(camera);
    });
      const targets = [...byRow.entries()].sort(([a], [b]) => a - b).flatMap(([row, cameras]) => {
      const ordered = [...cameras].sort((a, b) => a.position[0] - b.position[0]);
      if (row % 2) ordered.reverse();
        return ordered.map((camera) => [camera.position[0], camera.position[1] + 0.62, camera.position[2]]);
    });
      const safePath = [];
      targets.forEach((target) => {
        if (safePath.length) safePath.push(...connect(safePath.at(-1), target));
        safePath.push(target);
      });
      return { status, points: safePath, targets: targets.length };
    });
  }, [inspectionTarget, mode, survey]);

  useEffect(() => {
    let distance = 0;
    inspectionRoutes.forEach((route) => { for (let index = 1; index < route.points.length; index += 1) distance += new THREE.Vector3(...route.points[index - 1]).distanceTo(new THREE.Vector3(...route.points[index])); });
    const targets = inspectionRoutes.reduce((sum, route) => sum + route.targets, 0);
    const waypoints = inspectionRoutes.reduce((sum, route) => sum + route.points.length, 0);
    const cruiseSpeed = 8;
    const duration = distance / cruiseSpeed;
    setInspectionStats({
      distance,
      targets,
      waypoints,
      duration,
      battery: Math.min(100, (duration / (43 * 60)) * 100),
    });
  }, [inspectionRoutes, setInspectionStats]);

  return (
    <group>
      {inspectionRoutes.map((route) => route.points.length > 1 && <group key={`inspection-${route.status}`}>
        <Line points={route.points} color={route.status === 'healthy' ? '#53d989' : route.status === 'diseased' ? '#ff625b' : route.status === 'low-iron' ? '#9da5a2' : route.status === 'mildew' ? '#22c7d6' : '#ff9f32'} lineWidth={7} transparent opacity={0.24} />
        <Line
          points={route.points}
          color={route.status === 'healthy' ? '#b8ffd0' : route.status === 'diseased' ? '#ffaaa5' : route.status === 'low-iron' ? '#d8dddb' : route.status === 'mildew' ? '#8bf2fa' : '#ffc06e'}
          lineWidth={2.2}
          dashed
          dashSize={0.48}
          gapSize={0.16}
          transparent
          opacity={1}
        />
      </group>)}
      {showTrace && survey.rows.flatMap((row, rowIndex) => row.segments.map((segment, segmentIndex) => (
        <Line
          key={`row-${rowIndex}-${segmentIndex}`}
          points={segment.points}
          color={rowColor}
          lineWidth={0.8}
          transparent
          opacity={darkMode ? 0.52 : 0.72}
          dashed
          dashSize={0.1}
          gapSize={0.2}
        />
      )))}

      {survey.cameras.map(camera => (
        <group key={camera.id}>
          {showCameras && <Cone
            args={[0.7, 2.2, 16, 1, true]}
            position={camera.position}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <meshBasicMaterial
              color="#46534d"
              transparent
              opacity={0.48}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </Cone>}
          {showPlantMarkers && <Box
            args={[2.75, 0.55, 0.55]}
            position={[camera.position[0], camera.position[1], camera.position[2] + 2.35]}
          >
            <meshBasicMaterial
              color={
                camera.status === 'low-iron'
                  ? '#8b9290'
                  : camera.status === 'mildew'
                    ? '#22b8c7'
                    : camera.status === 'diseased'
                      ? '#b34d4d'
                      : camera.status === 'risk'
                        ? '#e58a2b'
                        : '#4f8a62'
              }
              transparent
              opacity={0.82}
            />
          </Box>}
          {showPlantMarkers && (mode === 'locator' || ['low-iron', 'mildew', 'risk'].includes(camera.status)) && <Html
            position={[camera.position[0], camera.position[1] + 0.72, camera.position[2] + 2.35]}
            center
            distanceFactor={18}
            style={{ pointerEvents: 'none' }}
          >
            <div style={{
              padding: '5px 10px',
              whiteSpace: 'nowrap',
              color: camera.status === 'low-iron' ? '#202422' : '#ffffff',
              background: camera.status === 'healthy' ? '#3f7452' : camera.status === 'diseased' ? '#9f4141' : camera.status === 'low-iron' ? '#aab0ae' : camera.status === 'mildew' ? '#159aa8' : '#c96f18',
              border: '1px solid rgba(255,255,255,.55)',
              boxShadow: '0 2px 6px rgba(0,0,0,.35)',
              font: '700 16px Manrope, sans-serif',
              letterSpacing: '0.03em',
            }}>
              {camera.status === 'healthy' ? 'HEALTHY' : camera.status === 'diseased' ? 'DISEASED' : camera.status === 'low-iron' ? 'LOW IRON' : camera.status === 'mildew' ? 'MILDEW' : 'AT RISK'}
            </div>
          </Html>}
        </group>
      ))}
    </group>
  );
}
