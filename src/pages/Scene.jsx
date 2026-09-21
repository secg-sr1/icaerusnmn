import React, { useEffect, useState, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useStore } from '../store/useStore';

import api from '../services/api';

import EnhancedLeavesPosition from '../components/EnhancedLeavesPosition';
import EnhancedSensorsPosition from '../components/EnhancedSensorsPosition';
import DronePath from '../components/DronePath';
import PlantLocatorSurveyOverlay from '../components/PlantLocatorSurveyOverlay';
import CameraController from '../components/CameraController';
import DroneSimulator from '../components/DroneSimulator';
import TraceDroneSimulation from '../components/TraceDroneSimulation';
import ReconstructionPointCloud from '../components/ReconstructionPointCloud';

function StateBox({ darkmode, children }) {
    return (
        <Box sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            width: '100%',
            gap: 2,
            bgcolor: darkmode ? 'rgba(18,18,18,0.8)' : 'rgba(250,250,250,0.8)',
        }}>
            {children}
        </Box>
    );
}

export default function Scene({ darkmode, onMarkerClick, hideLabels = false, onCameraReady, onPointCloudReady }) {
    const [points, setPoints] = useState(null); // Float32Array
    const [colors, setColors] = useState(null); // Uint8Array (normalized in BufferAttribute)
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const cameraControlsRef = useRef({ camera: null, controls: null });

    const dateChange = useStore((state) => state.dateChange);
    const selectedType = useStore((state) => state.value);
    const showTrace = useStore((state) => state.showTrace);
    const showRecordedTrace = useStore((state) => state.showRecordedTrace);
    const showCameras = useStore((state) => state.showCameras);
    const showLabels = useStore((state) => state.showLabels);
    const showPlantLocator = useStore((state) => state.showPlantLocator);
    const showPlantDiseases = useStore((state) => state.showPlantDiseases);
    const showPlantRisk = useStore((state) => state.showPlantRisk);
    const showSimulator = useStore((state) => state.showSimulator);
    const showPathGenerator = useStore((state) => state.showPathGenerator);
    const traceSource = useStore((state) => state.traceSource);

    const pointCloudBounds = React.useMemo(() => {
        if (!points?.length) return null;
        const min = [Infinity, Infinity, Infinity];
        const max = [-Infinity, -Infinity, -Infinity];
        for (let index = 0; index < points.length; index += 3) {
            for (let axis = 0; axis < 3; axis += 1) {
                const value = points[index + axis];
                if (value < min[axis]) min[axis] = value;
                if (value > max[axis]) max[axis] = value;
            }
        }
        return { min, max };
    }, [points]);

    useEffect(() => {
        if (points?.length && onPointCloudReady) onPointCloudReady({ points, colors });
    }, [colors, onPointCloudReady, points]);

    useEffect(() => {
        const fetchPointCloudData = async () => {
            setLoading(true);
            setError(null);
            try {
                const { data: flightData } = await api.get(`/items/icaerus_flights`, {
                    params: { filter: { date_flight: { _eq: dateChange } } }
                });

                const flight = flightData.data[0];

                let assetId;
                if (selectedType === 'NDVI') assetId = flight.pointcloud_ndvi;
                else if (selectedType === 'NIR') assetId = flight.pointcloud_nir;
                else assetId = flight.pointcloud_rgb;

                if (!assetId) throw new Error(`No ${selectedType} point cloud available for this date.`);

                // Prefer binary .pcbin (fast) if the Directus file indicates it.
                let isPcbin = false;
                try {
                    const { data: metaRes } = await api.get(`/files/${assetId}`, {
                        params: { fields: 'type,filename_download,filename_disk' }
                    });
                    const meta = metaRes?.data;
                    const name = meta?.filename_download || meta?.filename_disk || '';
                    const type = meta?.type || '';
                    isPcbin = String(name).toLowerCase().endsWith('.pcbin') || String(type).toLowerCase() === 'application/octet-stream';
                } catch {
                    // Non-fatal. We'll fall back to CSV parsing.
                    isPcbin = false;
                }

                if (isPcbin) {
                    const assetResponse = await api.get(`/assets/${assetId}`, {
                        responseType: 'arraybuffer',
                        timeout: 120000,
                    });

                    const buf = assetResponse.data;
                    const view = new DataView(buf);
                    const magic =
                        String.fromCharCode(view.getUint8(0)) +
                        String.fromCharCode(view.getUint8(1)) +
                        String.fromCharCode(view.getUint8(2)) +
                        String.fromCharCode(view.getUint8(3));
                    if (magic !== 'PCB1') throw new Error('Unsupported point cloud binary format.');
                    const version = view.getUint32(4, true);
                    if (version !== 1) throw new Error(`Unsupported point cloud binary version: ${version}`);
                    const n = view.getUint32(8, true);
                    const flags = view.getUint32(12, true);
                    const hasRgb = (flags & 1) === 1;

                    const headerBytes = 16;
                    const posBytes = n * 3 * 4;
                    const colBytes = n * 3;
                    const totalNeeded = headerBytes + posBytes + (hasRgb ? colBytes : 0);
                    if (buf.byteLength < totalNeeded) throw new Error('Corrupt point cloud binary: truncated.');

                    const positions = new Float32Array(buf, headerBytes, n * 3);
                    const rgb = hasRgb ? new Uint8Array(buf, headerBytes + posBytes, n * 3) : null;

                    setPoints(positions);
                    setColors(rgb);
                    setLoading(false);
                    return;
                }

                // CSV fallback (slow, but compatible with existing assets).
                const assetResponse = await api.get(`/assets/${assetId}`, {
                    responseType: 'text',
                    timeout: 120000,
                });

                const text = assetResponse.data;
                const lines = text.split('\n');
                const pointCloudData = [];
                const colorBytes = [];
                const batchSize = 5000;
                let currentIndex = 0;

                const processBatch = () => {
                    const endIndex = Math.min(currentIndex + batchSize, lines.length);

                    for (let i = currentIndex; i < endIndex; i++) {
                        const line = lines[i]?.trim();
                        if (!line) continue;

                        const values = line.split(',');
                        if (values.length >= 6) {
                            try {
                                const x = parseFloat(values[0]);
                                const y = parseFloat(values[1]);
                                const z = parseFloat(values[2]);
                                const r = parseFloat(values[3]);
                                const g = parseFloat(values[4]);
                                const b = parseFloat(values[5]);

                                if (!isNaN(x) && !isNaN(y) && !isNaN(z) &&
                                    !isNaN(r) && !isNaN(g) && !isNaN(b)) {
                                    pointCloudData.push(x, z, y);
                                    colorBytes.push(
                                        Math.max(0, Math.min(255, Math.round(r))),
                                        Math.max(0, Math.min(255, Math.round(g))),
                                        Math.max(0, Math.min(255, Math.round(b))),
                                    );
                                }
                            } catch {
                                continue;
                            }
                        }
                    }

                    currentIndex = endIndex;

                    if (endIndex < lines.length) {
                        requestAnimationFrame(processBatch);
                    } else {
                        setPoints(new Float32Array(pointCloudData));
                        setColors(new Uint8Array(colorBytes));
                        setLoading(false);
                    }
                };

                requestAnimationFrame(processBatch);

            } catch (err) {
                setError(err.message);
                setLoading(false);
            }
        };

        if (dateChange && selectedType) {
            fetchPointCloudData();
        }
    }, [dateChange, selectedType]);

    if (loading) {
        return (
            <StateBox darkmode={darkmode}>
                <CircularProgress size={60} sx={{ color: darkmode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)' }} />
                <Typography sx={{ fontFamily: 'Manrope, sans-serif', fontWeight: 400, fontSize: 14, color: darkmode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)' }}>
                    Loading point cloud...
                </Typography>
            </StateBox>
        );
    }

    if (error) {
        return (
            <StateBox darkmode={darkmode}>
                <Typography sx={{ fontFamily: 'Manrope, sans-serif', fontWeight: 500, fontSize: 16, color: darkmode ? 'rgba(244,67,54,0.9)' : 'rgba(244,67,54,0.8)' }}>
                    Error loading point cloud: {error}
                </Typography>
            </StateBox>
        );
    }

    if (!points || points.length === 0) {
        return (
            <StateBox darkmode={darkmode}>
                <Typography sx={{ fontFamily: 'Manrope, sans-serif', fontWeight: 400, fontSize: 14, color: darkmode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)' }}>
                    No point cloud data available
                </Typography>
            </StateBox>
        );
    }

    const handleCameraReady = (camera) => {
        cameraControlsRef.current.camera = camera;
        if (cameraControlsRef.current.camera && cameraControlsRef.current.controls && onCameraReady) {
            onCameraReady(cameraControlsRef.current);
        }
    };

    const handleControlsReady = (controls) => {
        cameraControlsRef.current.controls = controls;
        if (cameraControlsRef.current.camera && cameraControlsRef.current.controls && onCameraReady) {
            onCameraReady(cameraControlsRef.current);
        }
    };

    const showPlantAnalysis = showPlantLocator || showPlantDiseases || showPlantRisk;

    return (
        <Canvas
            camera={{ position: [50, 30, -50], fov: 75 }}
            gl={{ antialias: true }}
            onCreated={({ gl, camera }) => {
                gl.domElement.style.touchAction = 'none';
                handleCameraReady(camera);
            }}
        >
            <CameraController
                onCameraReady={handleCameraReady}
                onControlsReady={handleControlsReady}
            />
            <ambientLight intensity={0.5} />
            {!showPlantAnalysis && !showTrace && (
                <points>
                    <bufferGeometry>
                        <bufferAttribute
                            attach="attributes-position"
                            array={points}
                            itemSize={3}
                            count={points.length / 3}
                        />
                        <bufferAttribute
                            attach="attributes-color"
                            array={colors}
                            itemSize={3}
                            count={colors ? colors.length / 3 : 0}
                            normalized
                        />
                    </bufferGeometry>
                    <pointsMaterial size={0.02} vertexColors sizeAttenuation />
                </points>
            )}
            {showTrace && pointCloudBounds && <ReconstructionPointCloud points={points} colors={colors} bounds={pointCloudBounds} darkMode={darkmode} source={traceSource} />}

            {showLabels && !hideLabels && <EnhancedLeavesPosition onMarkerClick={onMarkerClick} />}
            {showLabels && !hideLabels && <EnhancedSensorsPosition onMarkerClick={onMarkerClick} />}
            {(showRecordedTrace || (showTrace && traceSource === 'json')) && <DronePath bounds={pointCloudBounds} points={points} darkMode={darkmode} navigate={showTrace && traceSource === 'json'} />}
            {showSimulator && pointCloudBounds && <DroneSimulator bounds={pointCloudBounds} points={points} darkMode={darkmode} />}
            {showTrace && traceSource === 'rows' && !showSimulator && pointCloudBounds && <TraceDroneSimulation bounds={pointCloudBounds} points={points} darkMode={darkmode} />}
            {showPathGenerator && pointCloudBounds && <TraceDroneSimulation bounds={pointCloudBounds} points={points} darkMode={darkmode} variant="path" />}
            {(showPlantAnalysis || (showTrace && traceSource === 'rows')) && !showPathGenerator && pointCloudBounds && (
                <PlantLocatorSurveyOverlay
                    bounds={pointCloudBounds}
                    points={points}
                    mode={showPlantRisk ? 'risk' : showPlantDiseases ? 'diseases' : 'locator'}
                    showCameras={showPlantAnalysis && showCameras}
                    showTrace={showTrace}
                    showPlantMarkers={showPlantAnalysis}
                />
            )}
        </Canvas>
    );
}
