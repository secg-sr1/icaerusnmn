import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Button,
  TextField,
  Typography,
  IconButton,
  Tooltip,
  CircularProgress,
  Chip,
  Collapse,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Divider,
  Checkbox,
  FormControlLabel
} from '@mui/material';
import {
  Search as SearchIcon,
  Home as HomeIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  NavigateNext as NavigateNextIcon,
  NavigateBefore as NavigateBeforeIcon,
  Stop as StopIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { useCameraControl } from '../hooks/useCameraControl';
import {
  findMarkerByName,
  findHealthiestMarker,
  findMostDiseasedMarker,
  filterMarkersByHealthiness,
  getMarkersInRegion
} from '../utils/markerDataUtils';

export default function CameraControlPanel({ darkMode = false, cameraControls, embedded = false }) {
  // Hidden by default; user expands when needed.
  const [expanded, setExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isNavigating, setIsNavigating] = useState(false);
  const [currentMarker, setCurrentMarker] = useState(null);
  const [tourMarkers, setTourMarkers] = useState([]);
  const [tourIndex, setTourIndex] = useState(-1);
  const [isTouring, setIsTouring] = useState(false);

  const dateChange = useStore((state) => state.dateChange);
  const setHighlightedMarkers = useStore((state) => state.setHighlightedMarkers);
  const showCameras = useStore((state) => state.showCameras);
  const setShowCameras = useStore((state) => state.setShowCameras);
  const showTrace = useStore((state) => state.showTrace);
  const setShowTrace = useStore((state) => state.setShowTrace);
  const showRecordedTrace = useStore((state) => state.showRecordedTrace);
  const setShowRecordedTrace = useStore((state) => state.setShowRecordedTrace);
  const showPlantLocator = useStore((state) => state.showPlantLocator);
  const showPlantDiseases = useStore((state) => state.showPlantDiseases);
  const showPlantRisk = useStore((state) => state.showPlantRisk);
  const plantModeActive = showPlantLocator || showPlantDiseases || showPlantRisk;
  const inspectionTarget = useStore((state) => state.inspectionRouteTarget);
  const setInspectionTarget = useStore((state) => state.setInspectionRouteTarget);
  const inspectionStats = useStore((state) => state.inspectionRouteStats);
  const inspectionMode = showPlantDiseases ? 'diseases' : showPlantRisk ? 'risk' : 'locator';
  const inspectionOptions = inspectionMode === 'diseases'
    ? [{ value: 'low-iron', label: 'Low iron' }, { value: 'mildew', label: 'Mildew' }, { value: 'both', label: 'All disease' }]
    : inspectionMode === 'risk'
      ? [{ value: 'healthy', label: 'Healthy' }, { value: 'risk', label: 'At risk' }, { value: 'both', label: 'All plants' }]
      : [{ value: 'healthy', label: 'Healthy' }, { value: 'diseased', label: 'Diseased' }, { value: 'both', label: 'All plants' }];
  const cameraControl = useCameraControl();

  useEffect(() => {
    if (!plantModeActive && showCameras) setShowCameras(false);
  }, [plantModeActive, setShowCameras, showCameras]);

  useEffect(() => {
    setInspectionTarget(null);
  }, [inspectionMode, setInspectionTarget]);

  // Set camera controls when provided
  useEffect(() => {
    if (cameraControls && cameraControls.camera && cameraControls.controls) {
      cameraControl.setCamera(cameraControls.camera);
      cameraControl.setControls(cameraControls.controls);
    }
  }, [cameraControls, cameraControl]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsNavigating(true);
    // Clear previous highlights
    setHighlightedMarkers([]);
    
    try {
      const marker = await findMarkerByName(searchQuery.trim(), dateChange);
      if (marker) {
        // Highlight the found marker
        setHighlightedMarkers([marker.name]);
        setCurrentMarker(marker);
        
        await cameraControl.focusOnMarker(marker.position, {
          duration: 2000,
          onComplete: () => {
            setIsNavigating(false);
          }
        });
      } else {
        alert(`Marker "${searchQuery}" not found`);
        setIsNavigating(false);
      }
    } catch (error) {
      console.error('Error navigating to marker:', error);
      setIsNavigating(false);
    }
  };

  const handleQuickAction = async (action) => {
    setIsNavigating(true);
    try {
      let marker;
      switch (action) {
        case 'healthiest':
          marker = await findHealthiestMarker(dateChange);
          break;
        case 'mostDiseased':
          marker = await findMostDiseasedMarker(dateChange);
          break;
        default:
          setIsNavigating(false);
          return;
      }

      if (marker) {
        // Highlight the marker
        setHighlightedMarkers([marker.name]);
        setCurrentMarker(marker);
        
        // Navigate to the marker
        await cameraControl.focusOnMarker(marker.position, {
          duration: 2000,
          onComplete: () => {
            setIsNavigating(false);
          }
        });
      } else {
        setIsNavigating(false);
      }
    } catch (error) {
      console.error('Error in quick action:', error);
      setIsNavigating(false);
    }
  };

  const handleRegionFocus = async (region) => {
    setIsNavigating(true);
    // Clear previous highlights
    setHighlightedMarkers([]);
    
    try {
      const markers = await getMarkersInRegion(dateChange, region);
      if (markers.length > 0) {
        // Highlight all markers in the region
        const markerNames = markers.map(m => m.name);
        setHighlightedMarkers(markerNames);
        
        const positions = markers.map(m => m.position);
        await cameraControl.focusOnMarkers(positions, {
          duration: 2000,
          onComplete: () => {
            setIsNavigating(false);
          }
        });
      } else {
        setIsNavigating(false);
      }
    } catch (error) {
      console.error('Error focusing on region:', error);
      setIsNavigating(false);
    }
  };

  const handleTour = async (filterType) => {
    setIsNavigating(true);
    // Clear previous highlights
    setHighlightedMarkers([]);
    
    try {
      let markers = [];
      switch (filterType) {
        case 'unhealthy':
          markers = await filterMarkersByHealthiness(dateChange, 0, 70);
          break;
        case 'healthy':
          markers = await filterMarkersByHealthiness(dateChange, 80, 100);
          break;
        default:
          setIsNavigating(false);
          return;
      }

      if (markers.length > 0) {
        setTourMarkers(markers);
        setTourIndex(0);
        setIsTouring(true);
        await tourNextMarker(markers, 0);
      } else {
        setIsNavigating(false);
      }
    } catch (error) {
      console.error('Error starting tour:', error);
      setIsNavigating(false);
    }
  };

  const tourNextMarker = async (markers, index) => {
    if (index >= markers.length) {
      setIsTouring(false);
      setTourIndex(-1);
      setIsNavigating(false);
      setHighlightedMarkers([]); // Clear highlights when tour ends
      return;
    }

    const marker = markers[index];
    // Highlight current marker in tour
    setHighlightedMarkers([marker.name]);
    
    await cameraControl.focusOnMarker(marker.position, {
      duration: 2000,
      onStart: () => {
        setCurrentMarker(marker);
        setTourIndex(index);
      },
      onComplete: async () => {
        // Wait 3 seconds before moving to next marker
        setTimeout(() => {
          tourNextMarker(markers, index + 1);
        }, 3000);
      }
    });
  };

  const handleStopTour = () => {
    cameraControl.stopAnimation();
    setIsTouring(false);
    setTourIndex(-1);
    setIsNavigating(false);
    setHighlightedMarkers([]); // Clear highlights when stopping tour
  };

  const handleReset = async () => {
    setIsNavigating(true);
    // Clear highlights when resetting
    setHighlightedMarkers([]);
    
    await cameraControl.resetCamera({
      duration: 2000,
      onComplete: () => {
        setIsNavigating(false);
        setCurrentMarker(null);
      }
    });
  };

  return (<>
    <Paper
      sx={{
        position: embedded ? 'relative' : 'absolute',
        top: embedded ? 'auto' : '12%',
        right: embedded ? 'auto' : 24,
        ...(embedded ? {} : (expanded ? { bottom: 24 } : { bottom: 'auto' })),
        width: embedded ? '100%' : 260,
        bgcolor: embedded ? 'transparent' : (darkMode ? 'rgba(18, 18, 18, 0.95)' : 'rgba(255, 255, 255, 0.95)'),
        backdropFilter: embedded ? 'none' : 'blur(10px)',
        borderRadius: 0,
        border: embedded ? 0 : (darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)'),
        borderTop: embedded ? 1 : undefined,
        borderColor: embedded ? 'divider' : undefined,
        boxShadow: embedded ? 'none' : '0 4px 20px rgba(0, 0, 0, 0.15)',
        zIndex: 1000,
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 1.25,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: expanded ? (darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)') : 0
        }}
      >
        <Typography
          sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 500,
            fontSize: 14,
            color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)'
          }}
        >
          Camera Control
        </Typography>
        <IconButton
          size="small"
          onClick={() => setExpanded(!expanded)}
          sx={{
            color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)'
          }}
        >
          {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </IconButton>
      </Box>

      {/* Content */}
      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <Box sx={{ px: 0, pt: 1.5, pb: 0.5, overflowY: 'auto', flex: 1 }}>
          {/* Loading state — shown until the point cloud is ready */}
          {!cameraControls && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, py: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <CircularProgress size={14} sx={{ color: darkMode ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)' }} />
                <Typography sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  fontSize: 12,
                  color: darkMode ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.55)',
                }}>
                  Loading point cloud…
                </Typography>
              </Box>
              <Typography sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                fontSize: 11,
                color: darkMode ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)',
                lineHeight: 1.5,
              }}>
                Camera controls will appear once the 3D model has finished loading.
              </Typography>
            </Box>
          )}

          {cameraControls && (<>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', mb: 1.5, borderBottom: 1, borderColor: 'divider', pb: 1 }}>
          <FormControlLabel
            control={<Checkbox size="small" checked={showCameras} disabled={!plantModeActive} onChange={(event) => setShowCameras(event.target.checked)} />}
            label="Cameras"
            sx={{ m: 0, '& .MuiFormControlLabel-label': { fontSize: 11, color: plantModeActive ? 'text.secondary' : 'text.disabled' } }}
          />
          <FormControlLabel
            control={<Checkbox size="small" checked={showRecordedTrace} onChange={(event) => setShowRecordedTrace(event.target.checked)} />}
            label="Recorded trace"
            sx={{ m: 0, '& .MuiFormControlLabel-label': { fontSize: 11, color: 'text.secondary' } }}
          />
          <FormControlLabel
            control={<Checkbox size="small" checked={showTrace} onChange={(event) => setShowTrace(event.target.checked)} />}
            label="Row trace"
            sx={{ m: 0, gridColumn: '1 / -1', '& .MuiFormControlLabel-label': { fontSize: 11, color: 'text.secondary' } }}
          />
        </Box>
        {/* Search */}
        <Box sx={{ mb: 2 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search marker..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleSearch();
              }
            }}
            InputProps={{
              endAdornment: (
                <IconButton
                  size="small"
                  onClick={handleSearch}
                  disabled={isNavigating || !searchQuery.trim()}
                  sx={{
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)'
                  }}
                >
                  {isNavigating ? <CircularProgress size={20} /> : <SearchIcon />}
                </IconButton>
              )
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                minHeight: 40,
                bgcolor: 'transparent',
                fontSize: 12,
                '& fieldset': {
                  borderColor: darkMode ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.16)'
                },
                '&:hover fieldset': { borderColor: 'text.secondary' },
              }
            }}
          />
        </Box>

        {/* Quick Actions */}
        <Box sx={{ mb: 2 }}>
          <Typography
            sx={{
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 400,
              fontSize: 11,
              color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
              mb: 0.75
            }}
          >
            Quick Actions
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.75 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => handleQuickAction('healthiest')}
              disabled={isNavigating}
              sx={{
                justifyContent: 'center',
                textTransform: 'none',
                fontFamily: 'Manrope, sans-serif',
                fontSize: 11,
                py: 0.7,
                px: 1,
                borderColor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
                color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)'
              }}
            >
              Healthiest
            </Button>
            <Button
              variant="outlined"
              size="small"
              onClick={() => handleQuickAction('mostDiseased')}
              disabled={isNavigating}
              sx={{
                justifyContent: 'center',
                textTransform: 'none',
                fontFamily: 'Manrope, sans-serif',
                fontSize: 11,
                py: 0.7,
                px: 1,
                borderColor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
                color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)'
              }}
            >
              Most Diseased
            </Button>
          </Box>
        </Box>

        {/* Regions */}
        <Box sx={{ mb: 2 }}>
          <Typography
            sx={{
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 400,
              fontSize: 11,
              color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
              mb: 0.75
            }}
          >
            Regions
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.5 }}>
            {['North', 'South', 'East', 'West', 'Center'].map((region) => (
              <Button
                key={region}
                variant="outlined"
                size="small"
                onClick={() => handleRegionFocus(region)}
                disabled={isNavigating}
                sx={{
                  textTransform: 'none',
                  fontFamily: 'Manrope, sans-serif',
                  fontSize: 11,
                  py: 0.5,
                  px: 0.5,
                  borderColor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
                  color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)',
                  minWidth: 'auto'
                }}
              >
                {region}
              </Button>
            ))}
          </Box>
        </Box>

        {/* Tours */}
        <Box sx={{ mb: 2 }}>
          <Typography
            sx={{
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 400,
              fontSize: 11,
              color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
              mb: 0.75
            }}
          >
            Tours
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.75 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => handleTour('unhealthy')}
              disabled={isNavigating || isTouring}
              sx={{
                justifyContent: 'center',
                textTransform: 'none',
                fontFamily: 'Manrope, sans-serif',
                fontSize: 12,
                py: 0.75,
                px: 1,
                borderColor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
                color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)'
              }}
            >
              Unhealthy
            </Button>
            <Button
              variant="outlined"
              size="small"
              onClick={() => handleTour('healthy')}
              disabled={isNavigating || isTouring}
              sx={{
                justifyContent: 'center',
                textTransform: 'none',
                fontFamily: 'Manrope, sans-serif',
                fontSize: 12,
                py: 0.75,
                px: 1,
                borderColor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
                color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)'
              }}
            >
              Healthy
            </Button>
            {isTouring && (
              <Button
                variant="outlined"
                size="small"
                onClick={handleStopTour}
                startIcon={<StopIcon sx={{ fontSize: 14 }} />}
                sx={{
                    justifyContent: 'center',
                    gridColumn: '1 / -1',
                  textTransform: 'none',
                  fontFamily: 'Manrope, sans-serif',
                  fontSize: 11,
                  py: 0.75,
                  px: 1,
                  borderColor: 'rgba(244, 67, 54, 0.5)',
                  color: 'rgba(244, 67, 54, 0.9)'
                }}
              >
                Stop ({tourIndex + 1}/{tourMarkers.length})
              </Button>
            )}
          </Box>
        </Box>

        {/* Current Marker Info */}
        {currentMarker && (
          <Box
            sx={{
              mt: 1.5,
              p: 1,
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
              borderRadius: 1,
              border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)'
            }}
          >
            <Typography
              sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 500,
                fontSize: 12,
                color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)',
                mb: 0.75
              }}
            >
              {currentMarker.name}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              <Chip
                label={`H: ${currentMarker.metrics?.healthiness || 'N/A'}%`}
                size="small"
                sx={{
                  fontSize: 9,
                  height: 20,
                  fontFamily: 'Manrope, sans-serif',
                  bgcolor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                  color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)'
                }}
              />
              <Chip
                label={`R: ${currentMarker.metrics?.riskDisease || 'N/A'}%`}
                size="small"
                sx={{
                  fontSize: 9,
                  height: 20,
                  fontFamily: 'Manrope, sans-serif',
                  bgcolor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                  color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)'
                }}
              />
              <Chip
                label={`D: ${currentMarker.metrics?.diseaseCount || 'N/A'}`}
                size="small"
                sx={{
                  fontSize: 9,
                  height: 20,
                  fontFamily: 'Manrope, sans-serif',
                  bgcolor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                  color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)'
                }}
              />
            </Box>
          </Box>
        )}

        {/* Reset Button */}
        <Box sx={{ mt: 2, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
          <Button
            fullWidth
            variant="outlined"
            size="small"
            onClick={handleReset}
            disabled={isNavigating}
            startIcon={<HomeIcon sx={{ fontSize: 16 }} />}
            sx={{
              textTransform: 'none',
              fontFamily: 'Manrope, sans-serif',
              fontSize: 12,
              py: 0.8,
              borderColor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
              color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)'
            }}
          >
            Reset View
          </Button>
        </Box>
        </>)}
        </Box>
      </Collapse>
    </Paper>
    {plantModeActive && <Box sx={{ mt: 1.5, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
      <Typography sx={{ fontSize: 14, fontWeight: 500 }}>Inspection route</Typography>
      <Typography sx={{ mt: 0.35, mb: 1.15, color: 'text.secondary', fontSize: 10 }}>Mavic 3M optimized travel through the visible {inspectionMode === 'diseases' ? 'disease classes' : inspectionMode === 'risk' ? 'risk classes' : 'plant classes'}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.6 }}>
        {inspectionOptions.map((option) => <Button key={option.value} variant={inspectionTarget === option.value ? 'contained' : 'outlined'} onClick={() => setInspectionTarget(inspectionTarget === option.value ? null : option.value)} sx={{ px: 0.4, fontSize: 9.5, textTransform: 'none' }}>{option.label}</Button>)}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 1, color: 'text.secondary' }}>
        <Box sx={{ width: 25, borderTop: `3px dashed ${inspectionTarget === 'healthy' ? '#b8ffd0' : ['diseased', 'low-iron', 'mildew'].includes(inspectionTarget) ? '#ffaaa5' : inspectionTarget === 'risk' ? '#ffc06e' : '#fff0a6'}` }} />
        <Typography sx={{ fontSize: 9.5 }}>{inspectionTarget ? `${inspectionOptions.find((option) => option.value === inspectionTarget)?.label} path highlighted` : 'Select a class to display its route'}</Typography>
      </Box>
      {inspectionTarget && <Box sx={{ mt: 1.25, pt: 1.15, borderTop: 1, borderColor: 'divider' }}>
        <Typography sx={{ mb: 0.8, fontSize: 10.5, fontWeight: 600 }}>Estimated flight · DJI Mavic 3M</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
          {[['Distance', `${inspectionStats.distance.toFixed(1)} m`], ['Targets', inspectionStats.targets], ['Waypoints', inspectionStats.waypoints], ['Flight time', `${Math.floor(inspectionStats.duration / 60)}m ${Math.round(inspectionStats.duration % 60)}s`], ['Cruise speed', '8.0 m/s'], ['Battery use', `${inspectionStats.battery.toFixed(1)}%`]].map(([label, value]) => <Box key={label}><Typography sx={{ color: 'text.secondary', fontSize: 9 }}>{label}</Typography><Typography sx={{ fontSize: 11.5, fontWeight: 500 }}>{value}</Typography></Box>)}
        </Box>
      </Box>}
    </Box>}
  </>);
}
