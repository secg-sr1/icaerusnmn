import React, { useState, useEffect, useCallback } from 'react';
import { Box, Typography, ToggleButton, ToggleButtonGroup, LinearProgress, Button } from '@mui/material';
import DateSelector from '../components/DateSelector';
import { useStore } from '../store/useStore';
import { useParams, useNavigate } from 'react-router-dom';
import MapWithTiles from './MapWithTiles';
import LeafCardPopup from '../components/LeafCardPopup';
import PageLayout from '../components/PageLayout';
import { getKPIData } from '../utils/kpiUtils';
import { ArrowForward } from '@mui/icons-material';
import { LAYER_TYPES, getTileId, fetchAvailableTilesets } from '../services/tiles';

export default function Map() {
    useEffect(() => { document.title = 'ICAERUS · Map'; }, []);

    const darkMode = useStore(state => state.darkMode);
    const [selectedImageId, setSelectedImageId] = useState(null);
    const [popupOpen, setPopupOpen] = useState(false);
    const [selectedMarker, setSelectedMarker] = useState(null);

    const { dateType } = useParams();
    const navigate = useNavigate();

    const setDateChange = useStore(state => state.setDateChange);
    const setValue = useStore(state => state.setValue);
    const dateChange = useStore(state => state.dateChange);
    const selectedType = useStore(state => state.value);
    const kpiData = getKPIData(dateChange);

    // Tilesets the tile server actually has; null until loaded (or if the
    // list can't be fetched), in which case every layer stays enabled.
    const [availableTilesets, setAvailableTilesets] = useState(null);
    useEffect(() => {
        let cancelled = false;
        fetchAvailableTilesets().then((ids) => { if (!cancelled) setAvailableTilesets(ids); });
        return () => { cancelled = true; };
    }, []);

    const isLayerAvailable = useCallback(
        (type) => !availableTilesets || !dateChange || availableTilesets.has(getTileId(dateChange, type)),
        [availableTilesets, dateChange],
    );

    useEffect(() => {
        if (dateChange && selectedType) {
            setSelectedImageId(getTileId(dateChange, selectedType));
        }
    }, [dateChange, selectedType]);

    // If the selected layer has no imagery for this flight, switch to the
    // first layer that does, instead of showing an empty map.
    useEffect(() => {
        if (!availableTilesets || !dateChange || !selectedType) return;
        if (isLayerAvailable(selectedType)) return;
        const fallback = LAYER_TYPES.find(isLayerAvailable);
        if (fallback) navigate(`/orthomosaic/${dateChange}-${fallback}`, { replace: true });
    }, [availableTilesets, dateChange, selectedType, isLayerAvailable, navigate]);

    useEffect(() => {
        if (dateType) {
            const parts = dateType.split('-');
            const type = parts.pop();
            const date = parts.join('-');

            if (!date || !['RGB', 'NDVI', 'NIR'].includes(type)) {
                navigate('/orthomosaic/2024-08-30-RGB', { replace: true });
            } else if (date !== dateChange || type !== selectedType) {
                setDateChange(date);
                setValue(type);
            }
        }
    }, [dateType, dateChange, selectedType, navigate, setDateChange, setValue]);

    const handleMarkerClick = useCallback((markerName, coords) => {
        setSelectedMarker({ name: markerName, coords });
        setPopupOpen(true);
    }, []);

    const handleClosePopup = () => {
        setPopupOpen(false);
        setSelectedMarker(null);
    };

    const handleTypeChange = (_event, nextType) => {
        if (!nextType) return;
        navigate(`/orthomosaic/${dateChange}-${nextType}`, { replace: true });
    };

    return (
        <PageLayout>
            <Box component="header" sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1.5,
                px: { xs: 2, md: 2.5 },
                py: 1.25,
                flexShrink: 0,
                borderBottom: darkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
            }}>
                <Box><Typography sx={{ fontWeight: 500, fontSize: 16 }}>Canyelles Vineyard</Typography><Typography sx={{ color: 'text.secondary', fontSize: 12 }}>Flight overview · leaves and sensors</Typography></Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, ml: { sm: 'auto' }, flexWrap: 'wrap' }}>
                    <ToggleButtonGroup size="small" exclusive value={selectedType} onChange={handleTypeChange} aria-label="Imagery layer" sx={{ bgcolor: 'action.hover', p: 0.5, borderRadius: 0, '& .MuiToggleButton-root': { border: 0, borderRadius: '0 !important', px: 1.5, py: 0.6, color: 'text.secondary', '&.Mui-selected': { bgcolor: 'background.paper', color: 'text.primary', boxShadow: 1 }, '&.Mui-disabled': { color: 'text.disabled', opacity: 0.45 } } }}>
                        {LAYER_TYPES.map((type) => {
                            const available = isLayerAvailable(type);
                            return (
                                <ToggleButton
                                    key={type}
                                    value={type}
                                    disabled={!available}
                                    aria-label={available ? type : `${type} (no imagery for this flight)`}
                                >
                                    {type}
                                </ToggleButton>
                            );
                        })}
                    </ToggleButtonGroup>
                    <DateSelector darkMode={darkMode} setSelectedImageId={setSelectedImageId} />
                </Box>
            </Box>

            <Box sx={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', position: 'relative', overflow: { xs: 'auto', md: 'hidden' } }}>
              <Box sx={{ minHeight: { xs: 380, md: 0 }, position: 'relative' }}>
                <MapWithTiles
                    tileId={selectedImageId}
                    darkMode={darkMode}
                    onMarkerClick={handleMarkerClick}
                />
                <Box sx={{ position: 'absolute', left: 16, bottom: 16, zIndex: 5, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 1.25, px: 1.5, py: 1, fontSize: 12, color: 'text.secondary', boxShadow: 2 }}>{selectedType} · 19 observations</Box>
              </Box>
              <Box
                  component="img"
                  src="/icaerus-logo.png"
                  alt=""
                  aria-hidden="true"
                  sx={{
                      display: { xs: 'none', md: 'block' },
                      position: 'absolute',
                      top: '50%',
                      right: 248,
                      width: 28,
                      height: 28,
                      transform: 'translateY(-50%)',
                      objectFit: 'contain',
                      opacity: 0.55,
                      filter: 'grayscale(1)',
                      zIndex: 7,
                      pointerEvents: 'none',
                  }}
              />
              <Box component="aside" sx={{
                  position: { xs: 'static', md: 'absolute' },
                  top: { md: 0 },
                  right: { md: 0 },
                  zIndex: 6,
                  width: { xs: '100%', md: 240 },
                  maxHeight: { md: '100%' },
                  bgcolor: 'transparent',
                  backdropFilter: 'none',
                  border: 0,
                  p: 2,
                  overflowY: 'auto',
              }}>
                <Typography sx={{ fontWeight: 500, fontSize: 15 }}>Field health</Typography>
                <Typography sx={{ color: 'text.secondary', fontSize: 11, mb: 2 }}>Compared with the previous flight</Typography>
                <Box sx={{ py: 1.5, borderTop: 1, borderColor: 'divider' }}><Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}><Typography sx={{ color: 'text.secondary', fontSize: 11 }}>Healthy canopy</Typography><Typography sx={{ fontWeight: 500, fontSize: 14 }}>{kpiData?.healthiness.value ?? 0}%</Typography></Box><LinearProgress variant="determinate" value={kpiData?.healthiness.value ?? 0} sx={{ height: 5, borderRadius: 0, bgcolor: 'action.hover' }} /></Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 1.5, borderTop: 1, borderColor: 'divider' }}><Typography sx={{ color: 'text.secondary', fontSize: 11 }}>Disease risk</Typography><Typography sx={{ fontWeight: 500, fontSize: 14, color: 'warning.main' }}>{kpiData?.riskDisease.value ?? 0}%</Typography></Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 1.5, borderTop: 1, borderColor: 'divider' }}><Typography sx={{ color: 'text.secondary', fontSize: 11 }}>Detected issues</Typography><Typography sx={{ fontWeight: 500, fontSize: 14 }}>{kpiData?.diseases.value ?? 0}</Typography></Box>
                <Button fullWidth variant="contained" endIcon={<ArrowForward />} onClick={() => navigate('/insights')} sx={{ mt: 1.25, py: 0.9, fontSize: 12 }}>Review insights</Button>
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
