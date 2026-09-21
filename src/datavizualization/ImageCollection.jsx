import React, { useEffect, useState, useRef } from 'react';
import {
  Box,
  Card,
  CardMedia,
  CardContent,
  Typography,
  CircularProgress,
  IconButton,
  Tooltip,
} from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';

import api from '../services/api'; // ✅ import api service
import { applyThreshold, isOpenCVReady } from '../utils/imageThreshold';
import { getLeafHealthiness, getLeafVARI } from '../utils/leafDataUtils';
import { useStore } from '../store/useStore';
import { reportPalette } from '../theme/reportPalette';

export default function ImageCollection({ darkMode = false, thresholdValue: globalThresholdValue = 173 }) {
  const [images, setImages] = useState([]);
  const [processedImages, setProcessedImages] = useState({});
  const [processing, setProcessing] = useState({});
  const [thresholdEnabled, setThresholdEnabled] = useState({});
  const [curtainPosition, setCurtainPosition] = useState({}); // Position for each image (0-100%)
  const [isDragging, setIsDragging] = useState({});
  const openCVReadyRef = useRef(false);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const yymmddPrefix = (dateChange || '').replaceAll('-', '').slice(2, 8); // "2024-06-18" -> "240618"
        const filterAnd = [
          { type: { _nnull: true } },
          { folder: { _eq: 'dda0fedc-5d78-4fa5-a4ff-5885c73bd554' } },
          ...(yymmddPrefix ? [{ title: { _starts_with: yymmddPrefix } }] : []),
        ];

        const response = await api.get('/files', {
          params: {
            limit: 500,
            page: 1,
            sort: ['-uploaded_on'],
            fields: ['id', 'modified_on', 'type', 'title', 'filesize'],
            filter: { _and: filterAnd },
          },
        });

        setImages(response.data?.data || []);
      } catch (error) {
        console.error("Error fetching images:", error);
      }
    };

    fetchImages();
  }, [dateChange]);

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

  // Process individual image when threshold is enabled for that image
  const handleThresholdToggle = async (imageId, enabled) => {
    setThresholdEnabled(prev => ({ ...prev, [imageId]: enabled }));

    if (!enabled) {
      // Remove processed image when disabled
      setProcessedImages(prev => {
        const newState = { ...prev };
        delete newState[imageId];
        return newState;
      });
      // Reset curtain position
      setCurtainPosition(prev => {
        const newState = { ...prev };
        delete newState[imageId];
        return newState;
      });
      return;
    }

    // Initialize curtain position to 50% (middle) if not set
    if (curtainPosition[imageId] === undefined) {
      setCurtainPosition(prev => ({ ...prev, [imageId]: 50 }));
    }

    // Check if already processed
    if (processedImages[imageId] || processing[imageId]) return;

    // Wait for OpenCV if not ready
    if (!openCVReadyRef.current) {
      const checkOpenCV = setInterval(() => {
        if (isOpenCVReady()) {
          openCVReadyRef.current = true;
          clearInterval(checkOpenCV);
          processImage(imageId, globalThresholdValue);
        }
      }, 100);
      return;
    }

    processImage(imageId, globalThresholdValue);
  };

  // Reprocess all enabled images when global threshold value changes
  useEffect(() => {
    const enabledImageIds = Object.keys(thresholdEnabled).filter(id => thresholdEnabled[id] && !processing[id]);
    enabledImageIds.forEach(imageId => {
      processImage(imageId, globalThresholdValue);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalThresholdValue]);

  // Handle curtain dragging
  const handleMouseDown = (imageId, e) => {
    e.preventDefault();
    setIsDragging(prev => ({ ...prev, [imageId]: true }));
  };

  const handleMouseMove = (imageId, e) => {
    if (!isDragging[imageId]) return;

    const card = e.currentTarget.closest('[data-image-card]');
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setCurtainPosition(prev => ({ ...prev, [imageId]: percentage }));
  };

  const handleMouseUp = (imageId) => {
    setIsDragging(prev => {
      const newState = { ...prev };
      delete newState[imageId];
      return newState;
    });
  };

  // Add global mouse move and up handlers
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

  const processImage = async (imageId, thresholdVal = 127) => {
    setProcessing(prev => ({ ...prev, [imageId]: true }));

    try {
      const imageUrl = `${api.defaults.baseURL}/assets/${imageId}`;
      // Use binary thresholding with the specified threshold value
      const thresholdedUrl = await applyThreshold(imageUrl, 'binary', thresholdVal);
      setProcessedImages(prev => ({ ...prev, [imageId]: thresholdedUrl }));
    } catch (error) {
      console.error(`Error processing image ${imageId}:`, error);
      // Disable threshold on error
      setThresholdEnabled(prev => ({ ...prev, [imageId]: false }));
    } finally {
      setProcessing(prev => {
        const newState = { ...prev };
        delete newState[imageId];
        return newState;
      });
    }
  };

  return (
    <>
      {images.length === 0 ? (
        <Box sx={{ py: 8, textAlign: 'center' }}>
          <Typography sx={{ fontFamily: 'Manrope, sans-serif', color: darkMode ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.55)' }}>
            No leaves found for the selected date.
          </Typography>
        </Box>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(auto-fill, minmax(180px, 1fr))",
              sm: "repeat(auto-fill, minmax(220px, 1fr))",
              md: "repeat(auto-fill, minmax(240px, 1fr))",
            },
            gap: 2.5,
            padding: 0,
          }}
        >
          {images.map((image) => {
        let formattedDate = "Unknown Date";
        let formattedTitle = image.title;

        const parts = image.title?.split(" ");
        if (parts?.length === 4) {
          const rawDate = parts[0];
          const year = `20${rawDate.slice(0, 2)}`;
          const month = rawDate.slice(2, 4);
          const day = rawDate.slice(4, 6);
          formattedDate = `${year}-${month}-${day}`;
          formattedTitle = `${parts[1]}${parts[2]}-${parts[3]}`;
        }

        // Use consistent dummy data based on image ID
        const healthiness = getLeafHealthiness(image.id);
        const ndvi = getLeafVARI(image.id);

        const isThresholdEnabled = thresholdEnabled[image.id] || false;
        const isProcessed = !!processedImages[image.id];
        const isProcessing = processing[image.id] || false;
        const position = curtainPosition[image.id] !== undefined ? curtainPosition[image.id] : 50;
        const showCurtain = isThresholdEnabled && isProcessed;

        return (
          <Card 
            key={image.id}
            data-image-card={image.id}
            sx={{ 
              maxWidth: '100%',
              borderRadius: 3,
              overflow: 'hidden',
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.8)',
              border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
              boxShadow: darkMode 
                ? '0 2px 8px rgba(0, 0, 0, 0.3)' 
                : '0 2px 8px rgba(0, 0, 0, 0.08)',
              transition: 'all 0.3s ease',
              backdropFilter: 'blur(8px)',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: darkMode 
                  ? '0 8px 24px rgba(0, 0, 0, 0.4)' 
                  : '0 8px 24px rgba(0, 0, 0, 0.15)',
                borderColor: darkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)',
              }
            }}
          >
            <Box sx={{ position: 'relative', width: '100%', height: 240, overflow: 'hidden' }}>
              {isProcessing && (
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
                    borderRadius: '12px 12px 0 0'
                  }}
                >
                  <CircularProgress size={32} />
                </Box>
              )}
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
                <Tooltip title={isThresholdEnabled ? "Disable threshold" : "Enable threshold visualization"}>
                  <IconButton
                    size="small"
                    onClick={() => handleThresholdToggle(image.id, !isThresholdEnabled)}
                    disabled={isProcessing}
                    sx={{
                      padding: 0.5,
                      color: isThresholdEnabled
                        ? (darkMode ? 'rgb(173, 248, 2)' : 'rgb(0, 123, 255)')
                        : (darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)'),
                      '&:hover': {
                        bgcolor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                        color: isThresholdEnabled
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

              {/* Normal Image (Background) */}
              <CardMedia
                component="img"
                height="240"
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
                  zIndex: 0
                }}
              />

              {/* Thresholded Image (Left side) */}
              {showCurtain && (
                <>
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: `${position}%`,
                      height: '100%',
                      overflow: 'hidden',
                      zIndex: 1
                    }}
                  >
                    <CardMedia
                      component="img"
                      height="240"
                      image={processedImages[image.id]}
                      alt={`${image.title} - thresholded`}
                      sx={{
                        width: position > 0 ? `${100 / (position / 100)}%` : '100%',
                        minWidth: '100%',
                        height: '100%',
                        objectFit: "cover",
                        filter: 'grayscale(100%) contrast(1.2)',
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
                      left: `${position}%`,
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
            </Box>
            <CardContent 
              sx={{ 
                bgcolor: darkMode ? 'rgba(18, 18, 18, 0.6)' : 'rgba(250, 250, 250, 0.9)',
                color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)',
                p: 2,
                '&:last-child': { pb: 2 }
              }}
            >
              <Typography 
                variant="body2" 
                sx={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)',
                  fontSize: 11,
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 400,
                  mb: 0.5,
                  letterSpacing: '0.3px'
                }}
              >
                {formattedDate}
              </Typography>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 500,
                  color: darkMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.9)',
                  fontFamily: 'Manrope, sans-serif',
                  fontSize: 15,
                  mb: 1.5,
                  letterSpacing: '0.2px'
                }}
              >
                {formattedTitle}
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                <Typography 
                  sx={{ 
                    fontFamily: 'Manrope, sans-serif', 
                    fontWeight: 400, 
                    fontSize: 13,
                    color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.7)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: healthiness >= 90
                        ? reportPalette.health.good
                        : healthiness >= 80
                        ? reportPalette.health.ok
                        : reportPalette.health.bad,
                      display: 'inline-block'
                    }}
                  />
                  Healthiness: <strong style={{ fontWeight: 500 }}>{healthiness}%</strong>
                </Typography>
                <Typography 
                  sx={{ 
                    fontFamily: 'Manrope, sans-serif', 
                    fontWeight: 400, 
                    fontSize: 13,
                    color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.7)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: reportPalette.vari,
                      display: 'inline-block'
                    }}
                  />
                  VARI: <strong style={{ fontWeight: 500 }}>{ndvi}</strong>
                </Typography>
              </Box>
            </CardContent>
          </Card>
        );
          })}
        </Box>
      )}
    </>
  );
}
