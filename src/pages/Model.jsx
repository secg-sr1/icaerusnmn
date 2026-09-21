import React, { useState, useEffect, useCallback } from 'react';
import { Box, ToggleButton, ToggleButtonGroup, Typography, LinearProgress, Button } from '@mui/material';
import CameraControlPanel from '../components/CameraControlPanel';
import SimulatorPanel from '../components/SimulatorPanel';
import PathGeneratorPanel from '../components/PathGeneratorPanel';
import TracePanel from '../components/TracePanel';
import DateSelector from '../components/DateSelector';
import { useParams, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import LeafCardPopup from '../components/LeafCardPopup';
import Scene from './Scene';
import PageLayout from '../components/PageLayout';
import { getKPIData } from '../utils/kpiUtils';
import { ArrowForward } from '@mui/icons-material';

export default function Model() {
    useEffect(() => { document.title = 'ICAERUS · 3D Model'; }, []);

    const darkMode = useStore(state => state.darkMode);
    const [popupOpen, setPopupOpen] = useState(false);
    const [selectedMarker, setSelectedMarker] = useState(null);
    const [cameraControls, setCameraControls] = useState(null);
    const [simulatorPointCloud, setSimulatorPointCloud] = useState(null);

    const { dateType } = useParams();
    const navigate = useNavigate();
    const setDateChange = useStore(state => state.setDateChange);
    const setValue = useStore(state => state.setValue);
    const dateChange = useStore(state => state.dateChange);
    const selectedType = useStore(state => state.value);
    const kpiData = getKPIData(dateChange);
    const setHighlightedMarkers = useStore(state => state.setHighlightedMarkers);
    const showLabels = useStore(state => state.showLabels);
    const setShowLabels = useStore(state => state.setShowLabels);
    const showTrace = useStore(state => state.showTrace);
    const setShowTrace = useStore(state => state.setShowTrace);
    const setShowRecordedTrace = useStore(state => state.setShowRecordedTrace);
    const showPlantLocator = useStore(state => state.showPlantLocator);
    const setShowPlantLocator = useStore(state => state.setShowPlantLocator);
    const showPlantDiseases = useStore(state => state.showPlantDiseases);
    const setShowPlantDiseases = useStore(state => state.setShowPlantDiseases);
    const showPlantRisk = useStore(state => state.showPlantRisk);
    const setShowPlantRisk = useStore(state => state.setShowPlantRisk);
    const analysisSummary = useStore(state => state.plantAnalysisSummary);
    const showSimulator = useStore(state => state.showSimulator);
    const setShowSimulator = useStore(state => state.setShowSimulator);
    const resetSimulator = useStore(state => state.resetSimulator);
    const setShowCameras = useStore(state => state.setShowCameras);
    const showPathGenerator = useStore(state => state.showPathGenerator);
    const setShowPathGenerator = useStore(state => state.setShowPathGenerator);
    const resetPathGenerator = useStore(state => state.resetPathGenerator);
    const resetTrace = useStore(state => state.resetTrace);

    useEffect(() => {
        if (dateType) {
            const parts = dateType.split('-');
            const type = parts.pop();
            const date = parts.join('-');

            if (!date || !['RGB', 'NDVI', 'NIR'].includes(type)) {
                navigate('/model/2023-04-21-RGB', { replace: true });
            } else if (date !== dateChange || type !== selectedType) {
                setDateChange(date);
                setValue(type);
            }
        }
    }, [dateType, dateChange, navigate, selectedType, setDateChange, setValue]);

    const handleMarkerClick = useCallback((markerName, coords) => {
        setSelectedMarker({ name: markerName, coords });
        setPopupOpen(true);
        setHighlightedMarkers([markerName]);
    }, [setHighlightedMarkers]);

    const handleClosePopup = () => {
        setPopupOpen(false);
        setSelectedMarker(null);
    };

    const handleTypeChange = (_event, nextType) => {
        if (!nextType) return;
        navigate(`/model/${dateChange}-${nextType}`, { replace: true });
    };

    const togglePlantMode = (mode) => {
        setShowPathGenerator(false);
        if (showSimulator) {
            setShowSimulator(false);
            resetSimulator();
        }
        const nextLocator = mode === 'locator' ? !showPlantLocator : false;
        const nextDiseases = mode === 'diseases' ? !showPlantDiseases : false;
        const nextRisk = mode === 'risk' ? !showPlantRisk : false;
        setShowPlantLocator(nextLocator);
        setShowPlantDiseases(nextDiseases);
        setShowPlantRisk(nextRisk);
    };

    const toggleTrace = () => {
        const nextTrace = !showTrace;
        if (showSimulator) {
            setShowSimulator(false);
            resetSimulator();
        }
        setShowPlantLocator(false);
        setShowPlantDiseases(false);
        setShowPlantRisk(false);
        setShowCameras(false);
        setShowPathGenerator(false);
        setShowTrace(nextTrace);
        if (nextTrace) {
            resetTrace();
        }
    };

    const togglePathGenerator = () => {
        const nextPath = !showPathGenerator;
        if (showSimulator) resetSimulator();
        setShowSimulator(false);
        setShowTrace(false);
        setShowPlantLocator(false);
        setShowPlantDiseases(false);
        setShowPlantRisk(false);
        setShowCameras(false);
        setShowLabels(false);
        setShowPathGenerator(nextPath);
        if (nextPath) resetPathGenerator();
    };

    const toggleSimulator = () => {
        const nextSimulator = !showSimulator;
        setShowSimulator(nextSimulator);
        setShowPlantLocator(false);
        setShowPlantDiseases(false);
        setShowPlantRisk(false);
        setShowCameras(false);
        setShowLabels(false);
        setShowTrace(false);
        setShowRecordedTrace(false);
        setShowPathGenerator(false);
        resetSimulator();
    };

    const toggleSx = {
        border: 0,
        borderRadius: '0 !important',
        px: 1.25,
        py: 0.65,
        color: 'text.secondary',
        fontSize: 11,
        fontWeight: 500,
        textTransform: 'none',
        '&.Mui-selected': {
            bgcolor: 'background.paper',
            color: 'text.primary',
            boxShadow: 1,
        },
    };
    const analysisMode = showPlantRisk ? 'risk' : showPlantDiseases ? 'diseases' : showPlantLocator ? 'locator' : null;
    const analysisLabels = analysisMode === 'diseases'
        ? [{ key: 'healthy', label: 'Healthy', color: '#4f8a62' }, { key: 'low-iron', label: 'Low iron', color: '#8b9290' }, { key: 'mildew', label: 'Mildew', color: '#22b8c7' }]
        : analysisMode === 'risk'
            ? [{ key: 'healthy', label: 'Healthy', color: '#4f8a62' }, { key: 'risk', label: 'At risk', color: '#e58a2b' }]
            : [{ key: 'healthy', label: 'Healthy', color: '#4f8a62' }, { key: 'diseased', label: 'Diseased', color: '#b34d4d' }];

    return (
        <PageLayout>
            <Box component="header" sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1.25,
                px: { xs: 2, md: 2.5 },
                py: 1.25,
                flexShrink: 0,
                borderBottom: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
            }}>
                <Box>
                    <Typography sx={{ fontWeight: 500, fontSize: 16 }}>Canyelles Vineyard</Typography>
                    <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>3D flight model · plant-level analysis</Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1, ml: { md: 'auto' }, flexWrap: 'wrap' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: 'action.hover', p: 0.5 }} aria-label="Model layers">
                        <ToggleButton value="labels" selected={showLabels} onChange={() => setShowLabels(!showLabels)} sx={toggleSx}>Labels</ToggleButton>
                        <ToggleButton value="trace" selected={showTrace} onChange={toggleTrace} sx={toggleSx}>Trace</ToggleButton>
                        <ToggleButton value="path-generator" selected={showPathGenerator} onChange={togglePathGenerator} sx={toggleSx}>Path generator</ToggleButton>
                        <ToggleButton value="locator" selected={showPlantLocator} onChange={() => togglePlantMode('locator')} sx={toggleSx}>Locator</ToggleButton>
                        <ToggleButton value="diseases" selected={showPlantDiseases} onChange={() => togglePlantMode('diseases')} sx={toggleSx}>Diseases</ToggleButton>
                        <ToggleButton value="risk" selected={showPlantRisk} onChange={() => togglePlantMode('risk')} sx={toggleSx}>Risk</ToggleButton>
                        <ToggleButton value="simulator" selected={showSimulator} onChange={toggleSimulator} sx={toggleSx}>Simulator</ToggleButton>
                    </Box>

                    <ToggleButtonGroup
                        size="small"
                        exclusive
                        value={selectedType}
                        onChange={handleTypeChange}
                        aria-label="Point-cloud imagery"
                        sx={{ bgcolor: 'action.hover', p: 0.5, borderRadius: 0, '& .MuiToggleButton-root': { ...toggleSx, px: 1.5, fontSize: 12 } }}
                    >
                        <ToggleButton value="RGB">RGB</ToggleButton>
                        <ToggleButton value="NDVI">NDVI</ToggleButton>
                        <ToggleButton value="NIR">NIR</ToggleButton>
                    </ToggleButtonGroup>

                    <DateSelector darkMode={darkMode} />
                </Box>
            </Box>

            <Box sx={{ flex: 1, minHeight: 0, position: 'relative', overflow: { xs: 'auto', md: 'hidden' } }}>
                <Scene
                    darkmode={darkMode}
                    onMarkerClick={handleMarkerClick}
                    hideLabels={popupOpen}
                    onCameraReady={setCameraControls}
                    onPointCloudReady={setSimulatorPointCloud}
                />
                <Box component="aside" sx={{
                    position: { xs: 'static', md: 'absolute' },
                    top: { md: 0 },
                    right: { md: 0 },
                    zIndex: 999,
                    width: { xs: '100%', md: 260 },
                    maxHeight: { md: '100%' },
                    bgcolor: 'transparent',
                    p: 2,
                    overflowY: 'auto',
                }}>
                    <Typography sx={{ fontWeight: 500, fontSize: 15 }}>{analysisMode ? `${analysisMode === 'locator' ? 'Plant locator' : analysisMode === 'diseases' ? 'Plant diseases' : 'Plant risk'} insights` : 'Field health'}</Typography>
                    <Typography sx={{ color: 'text.secondary', fontSize: 11, mb: 2 }}>{analysisMode ? `${analysisSummary.total} plants modeled across ${analysisSummary.rows} rows` : 'Compared with the previous flight'}</Typography>
                    {analysisMode ? <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1.25 }}>
                        <Typography sx={{ color: 'text.secondary', fontSize: 10, mb: 0.8 }}>Visible classification</Typography>
                        {analysisLabels.map((item) => {
                            const count = analysisSummary[item.key] || 0;
                            const percentage = analysisSummary.total ? Math.round((count / analysisSummary.total) * 100) : 0;
                            return <Box key={item.key} sx={{ display: 'grid', gridTemplateColumns: '10px 1fr auto', alignItems: 'center', gap: 0.8, py: 0.75 }}>
                                <Box sx={{ width: 9, height: 9, bgcolor: item.color }} />
                                <Typography sx={{ fontSize: 11 }}>{item.label}</Typography>
                                <Typography sx={{ fontSize: 11, fontWeight: 500 }}>{count} · {percentage}%</Typography>
                            </Box>;
                        })}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1, pt: 1.2, borderTop: 1, borderColor: 'divider' }}>
                            <Typography sx={{ color: 'text.secondary', fontSize: 11 }}>Detected plants</Typography>
                            <Typography sx={{ fontSize: 13, fontWeight: 500 }}>{analysisSummary.total}</Typography>
                        </Box>
                    </Box> : <>
                        <Box sx={{ py: 1.5, borderTop: 1, borderColor: 'divider' }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}><Typography sx={{ color: 'text.secondary', fontSize: 11 }}>Healthy canopy</Typography><Typography sx={{ fontWeight: 500, fontSize: 14 }}>{kpiData?.healthiness.value ?? 0}%</Typography></Box>
                            <LinearProgress variant="determinate" value={kpiData?.healthiness.value ?? 0} sx={{ height: 5, borderRadius: 0, bgcolor: 'action.hover' }} />
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 1.5, borderTop: 1, borderColor: 'divider' }}><Typography sx={{ color: 'text.secondary', fontSize: 11 }}>Disease risk</Typography><Typography sx={{ fontWeight: 500, fontSize: 14, color: 'warning.main' }}>{kpiData?.riskDisease.value ?? 0}%</Typography></Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 1.5, borderTop: 1, borderColor: 'divider' }}><Typography sx={{ color: 'text.secondary', fontSize: 11 }}>Detected issues</Typography><Typography sx={{ fontWeight: 500, fontSize: 14 }}>{kpiData?.diseases.value ?? 0}</Typography></Box>
                    </>}
                    <Button fullWidth variant="contained" endIcon={<ArrowForward />} onClick={() => navigate('/insights')} sx={{ mt: 1.25, mb: 2, py: 0.9, fontSize: 12, borderRadius: 0 }}>Review insights</Button>
                    {showSimulator
                        ? <SimulatorPanel pointCloud={simulatorPointCloud} darkMode={darkMode} />
                        : showPathGenerator
                            ? <PathGeneratorPanel pointCloud={simulatorPointCloud} darkMode={darkMode} />
                            : showTrace
                                ? <TracePanel pointCloud={simulatorPointCloud} darkMode={darkMode} />
                                : <CameraControlPanel embedded darkMode={darkMode} cameraControls={cameraControls} />}
                </Box>
            </Box>

            <LeafCardPopup
                open={popupOpen}
                onClose={handleClosePopup}
                markerName={selectedMarker?.name}
                selectedDate={dateChange}
                darkMode={darkMode}
            />
        </PageLayout>
    );
}
