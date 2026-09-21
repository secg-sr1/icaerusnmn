import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import {
  Box,
  Card,
  CardMedia,
  CardContent,
  Typography,
  IconButton,
  ToggleButton,
  ToggleButtonGroup,
  Dialog,
  DialogContent,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import TuneIcon from '@mui/icons-material/Tune';
import { getLeafHealthiness, getLeafVARI } from '../utils/leafDataUtils';
import { applyThreshold, isOpenCVReady } from '../utils/imageThreshold';
import api from '../services/api';
import { format, parseISO, isValid } from 'date-fns';

export default function LeafCardPopup({ 
  open, 
  onClose, 
  markerName, 
  selectedDate, 
  darkMode = false 
}) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sideFilter, setSideFilter] = useState('both'); // 'front', 'back', 'both'
  const [thresholdEnabled, setThresholdEnabled] = useState({});
  const [processedImages, setProcessedImages] = useState({});
  const [processing, setProcessing] = useState({});
  const [curtainPosition, setCurtainPosition] = useState({});
  const [isDragging, setIsDragging] = useState({});
  const openCVReadyRef = useRef(false);
  const thresholdValue = 173; // Default threshold value

  const visibleImages = useMemo(() => images.filter(image => {
    const side = image.title?.split(' ').filter(Boolean).at(-1)?.toLowerCase();
    return sideFilter === 'both' || side === sideFilter;
  }), [images, sideFilter]);

  // Check OpenCV readiness
  useEffect(() => {
    const checkOpenCV = setInterval(() => {
      if (isOpenCVReady()) {
        openCVReadyRef.current = true;
        clearInterval(checkOpenCV);
      }
    }, 100);

    return () => clearInterval(checkOpenCV);
  }, []);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(
        `/files?limit=500&fields[]=id&fields[]=modified_on&fields[]=type&fields[]=title&fields[]=filesize&sort[]=-uploaded_on&page=1&filter[_and][0][type][_nnull]=true&filter[_and][1][folder][_eq]=dda0fedc-5d78-4fa5-a4ff-5885c73bd554`
      );

      // Format date for matching (e.g., "2024-06-18" -> "240618")
      const formattedDate = selectedDate.replaceAll('-', '').slice(2);
      
      // Filter images by date and name
      const filteredImages = response.data.data.filter(image => {
        if (!image.title) return false;
        
        const parts = image.title.split(" ").filter(p => p.length > 0); // Remove empty strings
        if (parts.length !== 4) return false;
        
        // Check date match (format: YYMMDD)
        const rawDate = parts[0];
        if (rawDate !== formattedDate) return false;
        
        // Check name match (parts[1] + parts[2] should match markerName, e.g., "26" + "B" = "26B")
        const imageName = `${parts[1]}${parts[2]}`;
        if (imageName.toUpperCase() !== markerName.toUpperCase()) return false;
        
        return true;
      });

      setImages(filteredImages);
    } catch (error) {
      console.error("Error fetching leaves:", error);
      setImages([]);
    } finally {
      setLoading(false);
    }
  }, [markerName, selectedDate]);

  useEffect(() => {
    if (open && markerName && selectedDate) {
      fetchLeaves();
    } else {
      setImages([]);
    }
  }, [open, markerName, selectedDate, fetchLeaves]);

  const formatDate = (dateString) => {
    try {
      const date = parseISO(dateString);
      if (isValid(date)) {
        return format(date, 'MMM dd, yyyy');
      }
      return dateString;
    } catch {
      return dateString;
    }
  };

  const formatTitle = (title) => {
    const parts = title?.split(" ");
    if (parts?.length === 4) {
      return `${parts[1]}${parts[2]}-${parts[3]}`;
    }
    return title;
  };

  const handleSideFilterChange = (event, newFilter) => {
    if (newFilter !== null) {
      setSideFilter(newFilter);
    }
  };

  const processImage = async (imageId, thresholdVal = 127) => {
    setProcessing(prev => ({ ...prev, [imageId]: true }));

    try {
      const imageUrl = `${api.defaults.baseURL}/assets/${imageId}`;
      const thresholdedUrl = await applyThreshold(imageUrl, 'damage', thresholdVal);
      setProcessedImages(prev => ({ ...prev, [imageId]: thresholdedUrl }));
    } catch (error) {
      console.error(`Error processing image ${imageId}:`, error);
      setThresholdEnabled(prev => ({ ...prev, [imageId]: false }));
    } finally {
      setProcessing(prev => {
        const newState = { ...prev };
        delete newState[imageId];
        return newState;
      });
    }
  };

  const handleThresholdToggle = async (imageId, enabled) => {
    setThresholdEnabled(prev => ({ ...prev, [imageId]: enabled }));

    if (!enabled) {
      setProcessedImages(prev => {
        const newState = { ...prev };
        delete newState[imageId];
        return newState;
      });
      setCurtainPosition(prev => {
        const newState = { ...prev };
        delete newState[imageId];
        return newState;
      });
      return;
    }

    if (curtainPosition[imageId] === undefined) {
      setCurtainPosition(prev => ({ ...prev, [imageId]: 50 }));
    }

    if (processedImages[imageId] || processing[imageId]) return;

    if (!openCVReadyRef.current) {
      const checkOpenCV = setInterval(() => {
        if (isOpenCVReady()) {
          openCVReadyRef.current = true;
          clearInterval(checkOpenCV);
          processImage(imageId, thresholdValue);
        }
      }, 100);
      return;
    }

    processImage(imageId, thresholdValue);
  };

  const handleMouseDown = (imageId, e) => {
    e.preventDefault();
    setIsDragging(prev => ({ ...prev, [imageId]: true }));
  };

  useEffect(() => {
    const handleGlobalMouseMove = (e) => {
      Object.keys(isDragging).forEach(imageId => {
        const card = document.querySelector(`[data-image-card="${imageId}"]`);
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
        setCurtainPosition(prev => ({ ...prev, [imageId]: percentage }));
      });
    };

    const handleGlobalMouseUp = () => {
      setIsDragging({});
    };

    if (Object.keys(isDragging).length > 0) {
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isDragging]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      transitionDuration={{ enter: 240, exit: 180 }}
      container={() => document.body} // Ensure it renders in body portal
      sx={{
        zIndex: 9999, // Ensure dialog is above 3D labels
        '& .MuiBackdrop-root': {
          zIndex: 9998, // Backdrop should be below dialog but above everything else
        }
      }}
      PaperProps={{
        sx: {
          bgcolor: darkMode ? 'rgba(18, 18, 18, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: 0,
          maxHeight: '85vh',
          width: '90%',
          maxWidth: '800px',
          boxShadow: 'none',
          border: darkMode 
            ? '1px solid rgba(255, 255, 255, 0.05)' 
            : '1px solid rgba(0, 0, 0, 0.05)',
          zIndex: 9999, // Explicit z-index for the paper
          position: 'relative',
        }
      }}
      BackdropProps={{
        sx: {
          backgroundColor: darkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)',
          zIndex: 9998,
        }
      }}
    >
      <DialogContent sx={{ p: 0 }}>
        <Box sx={{ p: 4 }}>
          {/* Header */}
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start', 
            mb: 4,
            pb: 3,
            borderBottom: darkMode 
              ? '1px solid rgba(255, 255, 255, 0.1)' 
              : '1px solid rgba(0, 0, 0, 0.08)'
          }}>
            <Box>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 500,
                  color: darkMode ? 'rgba(255, 255, 255, 0.98)' : 'rgba(0, 0, 0, 0.95)',
                  mb: 1,
                  letterSpacing: '-0.02em'
                }}
              >
                {markerName} - Leaves
              </Typography>
              <Typography 
                variant="body1" 
                sx={{ 
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 400,
                  color: darkMode ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.55)',
                  fontSize: 14
                }}
              >
                {formatDate(selectedDate)}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {/* Side Filter Toggle */}
              <ToggleButtonGroup
                value={sideFilter}
                exclusive
                onChange={handleSideFilterChange}
                size="small"
                sx={{
                  bgcolor: darkMode 
                    ? 'rgba(255, 255, 255, 0.05)' 
                    : 'rgba(0, 0, 0, 0.03)',
                  borderRadius: 2,
                  p: 0.5,
                  '& .MuiToggleButton-root': {
                    fontFamily: 'Manrope, sans-serif',
                    fontSize: 13,
                    fontWeight: 500,
                    px: 2.5,
                    py: 1,
                    border: 'none',
                    color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                    borderRadius: 1.5,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    transition: 'all 0.2s ease',
                    '&.Mui-selected': {
                      bgcolor: darkMode 
                        ? 'rgba(255, 255, 255, 0.2)' 
                        : 'rgba(0, 0, 0, 0.1)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.98)' : 'rgba(0, 0, 0, 0.95)',
                      boxShadow: darkMode 
                        ? '0 2px 8px rgba(0, 0, 0, 0.2)' 
                        : '0 2px 8px rgba(0, 0, 0, 0.08)',
                      '&:hover': {
                        bgcolor: darkMode 
                          ? 'rgba(255, 255, 255, 0.25)' 
                          : 'rgba(0, 0, 0, 0.12)',
                      }
                    },
                    '&:hover': {
                      bgcolor: darkMode 
                        ? 'rgba(255, 255, 255, 0.08)' 
                        : 'rgba(0, 0, 0, 0.05)',
                      color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                    }
                  }
                }}
              >
                <ToggleButton value="both">Both</ToggleButton>
                <ToggleButton value="front">Front</ToggleButton>
                <ToggleButton value="back">Back</ToggleButton>
              </ToggleButtonGroup>
              
              <Tooltip title={visibleImages.some(img => thresholdEnabled[img.id]) ? "Disable threshold for all" : "Enable threshold for all"}>
                <IconButton
                  onClick={(e) => {
                    e.stopPropagation();
                    // Toggle threshold for all images
                    const allEnabled = visibleImages.length > 0 && visibleImages.every(img => thresholdEnabled[img.id]);
                    visibleImages.forEach(img => {
                      handleThresholdToggle(img.id, !allEnabled);
                    });
                  }}
                  sx={{
                    color: visibleImages.some(img => thresholdEnabled[img.id])
                      ? (darkMode ? 'rgb(173, 248, 2)' : 'rgb(0, 123, 255)')
                      : (darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)'),
                    bgcolor: darkMode 
                      ? 'rgba(255, 255, 255, 0.05)' 
                      : 'rgba(0, 0, 0, 0.03)',
                    borderRadius: 2,
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      bgcolor: darkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
                      color: visibleImages.some(img => thresholdEnabled[img.id])
                        ? (darkMode ? 'rgb(173, 248, 2)' : 'rgb(0, 123, 255)')
                        : (darkMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.95)'),
                    }
                  }}
                >
                  <TuneIcon />
                </IconButton>
              </Tooltip>
              
              <IconButton
                onClick={onClose}
                sx={{
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)',
                  bgcolor: darkMode 
                    ? 'rgba(255, 255, 255, 0.05)' 
                    : 'rgba(0, 0, 0, 0.03)',
                  borderRadius: 2,
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: darkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
                    color: darkMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.95)',
                    transform: 'rotate(90deg)',
                  }
                }}
              >
                <CloseIcon />
              </IconButton>
            </Box>
          </Box>

          {/* Loading State */}
          {loading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
              <CircularProgress size={40} />
            </Box>
          )}

          {/* No Results */}
          {!loading && visibleImages.length === 0 && (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography 
                sx={{ 
                  fontFamily: 'Manrope, sans-serif',
                  color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                }}
              >
                No leaves found for {markerName} on {formatDate(selectedDate)}
              </Typography>
            </Box>
          )}

          {/* Images Grid */}
          {!loading && visibleImages.length > 0 && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(auto-fill, minmax(180px, 1fr))',
                  sm: 'repeat(auto-fill, minmax(220px, 1fr))',
                  md: 'repeat(auto-fill, minmax(240px, 1fr))',
                },
                gap: 2.5,
                maxHeight: 'calc(90vh - 240px)',
                overflowY: 'auto',
                pr: 1.5,
                pb: 1,
                scrollBehavior: 'smooth',
                '&::-webkit-scrollbar': { 
                  width: '8px',
                },
                '&::-webkit-scrollbar-track': { 
                  backgroundColor: 'transparent',
                  borderRadius: '4px'
                },
                '&::-webkit-scrollbar-thumb': { 
                  backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)',
                  borderRadius: '4px',
                  '&:hover': {
                    backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.35)',
                  }
                },
              }}
            >
              {visibleImages.map((image) => {
                const healthiness = getLeafHealthiness(image.id);
                const ndvi = getLeafVARI(image.id);

                return (
                  <Card 
                    key={image.id}
                    data-image-card={image.id}
                    sx={{ 
                      maxWidth: '100%',
                      borderRadius: 1,
                      overflow: 'hidden',
                      bgcolor: 'transparent',
                      border: darkMode 
                        ? '1px solid rgba(255, 255, 255, 0.05)' 
                        : '1px solid rgba(0, 0, 0, 0.05)',
                      boxShadow: 'none',
                      transition: 'transform 220ms cubic-bezier(0.2, 0, 0, 1), border-color 220ms ease, background-color 220ms ease',
                      backdropFilter: 'blur(10px)',
                      position: 'relative',
                      '&:hover': {
                        transform: 'translateY(-3px)',
                        borderColor: darkMode 
                          ? 'rgba(255, 255, 255, 0.08)' 
                          : 'rgba(0, 0, 0, 0.08)',
                        bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
                        '& .leaf-card-image': {
                          transform: 'scale(1.015)',
                        },
                      },
                      '&:focus-within': {
                        borderColor: 'text.secondary',
                      },
                      '@media (prefers-reduced-motion: reduce)': {
                        transition: 'none',
                        '& .leaf-card-image': { transition: 'none' },
                      }
                    }}
                  >
                    <Box sx={{ 
                      position: 'relative', 
                      width: '100%', 
                      height: 220, 
                      overflow: 'hidden',
                      bgcolor: darkMode ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.02)'
                    }}>
                      {processing[image.id] && (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: darkMode ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.8)',
                            zIndex: 2,
                            borderRadius: '16px 16px 0 0'
                          }}
                        >
                          <CircularProgress size={32} />
                        </Box>
                      )}
                      
                      {/* Normal Image (Background) */}
                      <CardMedia
                        className="leaf-card-image"
                        component="img"
                        height="220"
                        image={`${api.defaults.baseURL}/assets/${image.id}`}
                        alt={image.title}
                        sx={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: "cover",
                          backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                          zIndex: 0,
                          transition: 'transform 320ms cubic-bezier(0.2, 0, 0, 1)',
                        }}
                      />

                      {/* Thresholded Image (Left side) */}
                      {thresholdEnabled[image.id] && processedImages[image.id] && (
                        <>
                          <Box
                            sx={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: `${curtainPosition[image.id] || 50}%`,
                              height: '100%',
                              overflow: 'hidden',
                              zIndex: 1
                            }}
                          >
                            <CardMedia
                              component="img"
                              height="220"
                              image={processedImages[image.id]}
                              alt={`${image.title} - thresholded`}
                              sx={{
                                width: curtainPosition[image.id] > 0 ? `${100 / ((curtainPosition[image.id] || 50) / 100)}%` : '100%',
                                minWidth: '100%',
                                height: '100%',
                                objectFit: "cover",
                                objectPosition: 'left center'
                              }}
                            />
                          </Box>

                          {/* Curtain/Slider Line */}
                          <Box
                            onMouseDown={(e) => handleMouseDown(image.id, e)}
                            sx={{
                              position: 'absolute',
                              top: 0,
                              left: `${curtainPosition[image.id] || 50}%`,
                              width: '3px',
                              height: '100%',
                              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                              cursor: 'col-resize',
                              zIndex: 3,
                              transform: 'translateX(-50%)',
                              transition: isDragging[image.id] ? 'none' : 'left 0.1s ease',
                              '&:hover': {
                                width: '4px',
                                bgcolor: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                                boxShadow: darkMode 
                                  ? '0 0 8px rgba(255, 255, 255, 0.3)' 
                                  : '0 0 8px rgba(0, 0, 0, 0.3)'
                              },
                              '&::before': {
                                content: '""',
                                position: 'absolute',
                                top: '50%',
                                left: '50%',
                                transform: 'translate(-50%, -50%)',
                                width: '24px',
                                height: '24px',
                                borderRadius: '50%',
                                bgcolor: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                                border: darkMode ? '2px solid rgba(18, 18, 18, 0.8)' : '2px solid rgba(255, 255, 255, 0.9)',
                                boxShadow: darkMode 
                                  ? '0 2px 8px rgba(0, 0, 0, 0.5)' 
                                  : '0 2px 8px rgba(0, 0, 0, 0.3)',
                                pointerEvents: 'none'
                              }
                            }}
                          />
                        </>
                      )}

                      {/* Threshold Toggle Button */}
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          zIndex: 4,
                          bgcolor: darkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.9)',
                          borderRadius: '50%',
                          p: 0.25,
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
                          backdropFilter: 'blur(8px)'
                        }}
                      >
                        <Tooltip title={thresholdEnabled[image.id] ? "Disable threshold" : "Enable threshold visualization"}>
                          <IconButton
                            size="small"
                            onClick={() => handleThresholdToggle(image.id, !thresholdEnabled[image.id])}
                            disabled={processing[image.id]}
                            sx={{
                              padding: 0.5,
                              color: thresholdEnabled[image.id]
                                ? (darkMode ? 'rgb(173, 248, 2)' : 'rgb(0, 123, 255)')
                                : (darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)'),
                              '&:hover': {
                                bgcolor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                                color: thresholdEnabled[image.id]
                                  ? (darkMode ? 'rgb(173, 248, 2)' : 'rgb(0, 123, 255)')
                                  : (darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.8)'),
                              },
                              transition: 'all 0.2s ease'
                            }}
                          >
                            <TuneIcon sx={{ fontSize: 14 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                    <CardContent 
                      sx={{ 
                        bgcolor: 'transparent',
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)',
                        p: 2.5,
                        '&:last-child': { pb: 2.5 }
                      }}
                    >
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          color: darkMode ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.55)',
                          fontSize: 11,
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 400,
                          mb: 0.5,
                          letterSpacing: '0.2px'
                        }}
                      >
                        {formatDate(selectedDate)}
                      </Typography>
                      <Typography 
                        variant="h6" 
                        sx={{ 
                          fontWeight: 500,
                          color: darkMode ? 'rgba(255, 255, 255, 0.98)' : 'rgba(0, 0, 0, 0.95)',
                          fontFamily: 'Manrope, sans-serif',
                          fontSize: 15,
                          mb: 1.5,
                          letterSpacing: '-0.01em'
                        }}
                      >
                        {formatTitle(image.title)}
                      </Typography>
                      <Box sx={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        gap: 0.75,
                        pt: 0.75,
                        borderTop: darkMode 
                          ? '1px solid rgba(255, 255, 255, 0.08)' 
                          : '1px solid rgba(0, 0, 0, 0.06)'
                      }}>
                        <Typography 
                          sx={{ 
                            fontFamily: 'Manrope, sans-serif', 
                            fontWeight: 400, 
                            fontSize: 13,
                            color: darkMode ? 'rgba(255, 255, 255, 0.85)' : 'rgba(0, 0, 0, 0.75)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.75
                          }}
                        >
                          <Box
                            component="span"
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              bgcolor: healthiness >= 90 ? 'rgb(173, 248, 2)' : healthiness >= 80 ? 'rgb(255, 193, 7)' : 'rgb(244, 67, 54)',
                              display: 'inline-block',
                              boxShadow: healthiness >= 90 
                                ? '0 0 8px rgba(173, 248, 2, 0.5)' 
                                : healthiness >= 80 
                                ? '0 0 8px rgba(255, 193, 7, 0.5)' 
                                : '0 0 8px rgba(244, 67, 54, 0.5)',
                            }}
                          />
                          Healthiness: <strong style={{ fontWeight: 500, marginLeft: '4px' }}>{healthiness}%</strong>
                        </Typography>
                        <Typography 
                          sx={{ 
                            fontFamily: 'Manrope, sans-serif', 
                            fontWeight: 400, 
                            fontSize: 13,
                            color: darkMode ? 'rgba(255, 255, 255, 0.85)' : 'rgba(0, 0, 0, 0.75)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.75
                          }}
                        >
                          <Box
                            component="span"
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              bgcolor: 'rgb(0, 123, 255)',
                              display: 'inline-block',
                              boxShadow: '0 0 8px rgba(0, 123, 255, 0.5)',
                            }}
                          />
                          VARI: <strong style={{ fontWeight: 500, marginLeft: '4px' }}>{ndvi}</strong>
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                );
              })}
            </Box>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
