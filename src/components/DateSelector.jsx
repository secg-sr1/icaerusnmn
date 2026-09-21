import React, { useEffect, useState } from 'react';
import {
  Box,
  FormControl,
  Select,
  MenuItem,
  Typography,
  Chip
} from '@mui/material';
import { Add, Remove, ArrowUpward, ArrowDownward } from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
import { format, parseISO, isValid } from 'date-fns';
import { getKPIData } from '../utils/kpiUtils';

export default function DateSelector({ darkMode = false, setSelectedImageId }) {
  const [dates, setDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const setDateChange = useStore(state => state.setDateChange);
  const selectedType = useStore(state => state.value);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchDates = async () => {
      try {
        const response = await api.get('/items/icaerus_flights');
        const flightDates = response.data.data.map(flight => flight.date_flight);
        
        // Remove duplicates
        const uniqueDates = [...new Set(flightDates)];
        
        // Sort dates in descending order (newest first)
        const sortedDates = uniqueDates.sort((a, b) => {
          const dateA = parseISO(a);
          const dateB = parseISO(b);
          return dateB - dateA;
        });
        
        setDates(sortedDates);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching dates:", error);
        setLoading(false);
      }
  };

    fetchDates();
  }, []);

  const formatDate = (dateString) => {
    try {
      const date = parseISO(dateString);
      if (isValid(date)) {
        return format(date, 'MMM dd, yyyy'); // e.g., "Apr 21, 2023"
      }
      return dateString;
    } catch {
      return dateString;
    }
  };

  const formatDateShort = (dateString) => {
    try {
      const date = parseISO(dateString);
      if (isValid(date)) {
        const today = new Date();
        const diffTime = today - date;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
        
        return format(date, 'MMM dd, yyyy');
      }
      return dateString;
    } catch {
      return dateString;
    }
  };


  const handleDateChange = (event) => {
    const selectedDate = event.target.value;
    setDateChange(selectedDate);

    if (location.pathname.startsWith('/orthomosaic')) {
      navigate(`/orthomosaic/${selectedDate}-${selectedType}`, { replace: true });
    } else if (location.pathname.startsWith('/model')) {
      navigate(`/model/${selectedDate}-${selectedType}`, { replace: true });
    }

    // Update selected image ID if needed
    if (setSelectedImageId) {
      const formattedDate = selectedDate.replaceAll('-', '').slice(2);
      let tileId = `CROPPED_ORTHOMOSAIC_${formattedDate}`;
      if (selectedType === 'NDVI' || selectedType === 'NIR') {
        tileId += `_${selectedType}`;
      }
      setSelectedImageId(tileId);
    }
  };

  return (
    <FormControl 
      size="small"
      sx={{
        display: 'inline-flex',
        width: 'auto',
        minWidth: 'auto',
        maxWidth: '100%',
        flexShrink: 0,
        '& .MuiOutlinedInput-root': {
          bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
          borderRadius: 2,
          border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.06)',
          paddingRight: '32px !important',
          width: 'auto',
          minWidth: 'auto',
          maxWidth: '100%',
          '&:hover': {
            borderColor: darkMode ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'
          },
          '&.Mui-focused': {
            borderColor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'
          },
          '& fieldset': {
            border: 'none'
          }
        },
        '& .MuiSelect-select': {
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          fontSize: 13,
          color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)',
          py: 1.25,
          px: 1.25,
          pr: '28px !important',
          minHeight: 'auto',
          display: 'flex',
          alignItems: 'center',
          overflow: 'visible',
          width: 'auto'
        },
        '& .MuiSvgIcon-root': {
          color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.5)',
          position: 'absolute',
          right: 10,
          pointerEvents: 'none'
        }
      }}
    >
      <Select
        value={dateChange || ''}
        onChange={handleDateChange}
        displayEmpty
        disabled={loading}
        sx={{
          width: 'auto',
          minWidth: 'auto',
          '& .MuiSelect-select': {
            width: 'auto !important',
            minWidth: 'auto !important'
          }
        }}
        renderValue={(value) => {
          if (!value) return <Typography sx={{ fontFamily: 'Manrope, sans-serif', fontWeight: 300, fontSize: 13 }}>Select a date</Typography>;
          const kpiData = getKPIData(value);
          return (
            <Box sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: 1, flexWrap: 'nowrap', pr: '28px', width: 'auto' }}>
              <Typography sx={{ 
                fontFamily: 'Manrope, sans-serif', 
                fontWeight: 400,
                fontSize: 13,
                color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)',
                flexShrink: 0,
                whiteSpace: 'nowrap',
                lineHeight: 1.5
              }}>
                {formatDate(value)}
              </Typography>
              {kpiData && (
                <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', flexShrink: 0, flexWrap: 'nowrap', justifyContent: 'flex-end' }}>
                  {/* Healthiness Chip - no title inside, no arrow */}
                  <Chip
                    label={`${kpiData.healthiness.value}%`}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: 9,
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 400,
                      bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                      color: kpiData.healthiness.change > 0
                        ? (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(76, 175, 80, 0.85)')
                        : kpiData.healthiness.change < 0
                        ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(244, 67, 54, 0.85)')
                        : (darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'),
                      border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
                      borderRadius: 1,
                      px: 0.6,
                      minWidth: 'auto'
                    }}
                  />
                  
                  {/* Risk Disease Chip - no title inside */}
                  <Chip
                    label={`${kpiData.riskDisease.value}%`}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: 9,
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 400,
                      bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                      color: kpiData.riskDisease.change < 0
                        ? (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(76, 175, 80, 0.85)')
                        : kpiData.riskDisease.change > 0
                        ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(244, 67, 54, 0.85)')
                        : (darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'),
                      border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
                      borderRadius: 1,
                      px: 0.6,
                      minWidth: 'auto'
                    }}
                  />
                  
                  {/* Diseases Chip - no title inside */}
                  <Chip
                    label={kpiData.diseases.value}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: 9,
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 400,
                      bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                      color: kpiData.diseases.change < 0
                        ? (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(76, 175, 80, 0.85)')
                        : kpiData.diseases.change > 0
                        ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(244, 67, 54, 0.85)')
                        : (darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'),
                      border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
                      borderRadius: 1,
                      px: 0.6,
                      minWidth: 'auto'
                    }}
                  />
                </Box>
              )}
            </Box>
          );
        }}
        MenuProps={{
          PaperProps: {
            sx: {
              bgcolor: darkMode ? 'rgba(18, 18, 18, 0.95)' : 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
              borderRadius: 2,
              mt: 0.5,
              maxHeight: 400,
              width: 'fit-content',
              minWidth: 'auto',
              '& .MuiMenuItem-root': {
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                fontSize: 13,
                py: 1.25,
                px: 1.5,
                '&:hover': {
                  bgcolor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)'
                },
                '&.Mui-selected': {
                  bgcolor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
                  '&:hover': {
                    bgcolor: darkMode ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)'
                  }
                }
              }
            }
          }
        }}
      >
        {loading ? (
          <MenuItem disabled>
            <Typography sx={{ 
              fontFamily: 'Manrope, sans-serif', 
              fontWeight: 300,
              fontSize: 13,
              color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'
            }}>
              Loading dates...
            </Typography>
          </MenuItem>
        ) : dates.length === 0 ? (
          <MenuItem disabled>
            <Typography sx={{ 
              fontFamily: 'Manrope, sans-serif', 
              fontWeight: 300,
              fontSize: 13,
              color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'
            }}>
              No dates available
            </Typography>
          </MenuItem>
        ) : (
          dates.map((date) => {
            const kpiData = getKPIData(date);
            
            return (
              <MenuItem key={date} value={date}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%', gap: 2 }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <Typography sx={{ 
                      fontFamily: 'Manrope, sans-serif', 
                      fontWeight: 400,
                      fontSize: 13,
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.85)',
                      lineHeight: 1.4
                    }}>
                      {formatDate(date)}
                    </Typography>
                    <Typography sx={{ 
                      fontFamily: 'Manrope, sans-serif', 
                      fontWeight: 300,
                      fontSize: 11,
                      color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                      mt: 0.25
                    }}>
                      {formatDateShort(date)}
                    </Typography>
                  </Box>
                  
                  {kpiData && (
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {/* Healthiness Chip - Green ▲ for increase (positive), Red ▼ for decrease (negative) */}
                      <Chip
                        icon={kpiData.healthiness.change > 0 ? (
                          <ArrowUpward sx={{ fontSize: 10 }} />
                        ) : kpiData.healthiness.change < 0 ? (
                          <ArrowDownward sx={{ fontSize: 10 }} />
                        ) : null}
                        label={`${kpiData.healthiness.value}%`}
                        size="small"
                        sx={{
                          height: 22,
                          fontSize: 10,
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 400,
                          bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                          color: kpiData.healthiness.change > 0
                            ? (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(76, 175, 80, 0.85)')
                            : kpiData.healthiness.change < 0
                            ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(244, 67, 54, 0.85)')
                            : (darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'),
                          border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
                          borderRadius: 1,
                          '& .MuiChip-icon': {
                            marginLeft: '4px',
                            marginRight: '-2px',
                            fontSize: 10,
                            color: kpiData.healthiness.change > 0
                              ? (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(76, 175, 80, 0.85)')
                              : kpiData.healthiness.change < 0
                              ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(244, 67, 54, 0.85)')
                              : (darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)')
                          }
                        }}
                      />
                      
                      {/* Risk Disease Chip - Green ▼ for decrease (positive/good), Red ▲ for increase (negative/bad) */}
                      <Chip
                        icon={kpiData.riskDisease.change < 0 ? (
                          <ArrowDownward sx={{ fontSize: 10 }} />
                        ) : kpiData.riskDisease.change > 0 ? (
                          <ArrowUpward sx={{ fontSize: 10 }} />
                        ) : null}
                        label={`${kpiData.riskDisease.value}%`}
                        size="small"
                        sx={{
                          height: 22,
                          fontSize: 10,
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 400,
                          bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                          color: kpiData.riskDisease.change < 0
                            ? (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(76, 175, 80, 0.85)')
                            : kpiData.riskDisease.change > 0
                            ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(244, 67, 54, 0.85)')
                            : (darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'),
                          border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
                          borderRadius: 1,
                          '& .MuiChip-icon': {
                            marginLeft: '4px',
                            marginRight: '-2px',
                            fontSize: 10,
                            color: kpiData.riskDisease.change < 0
                              ? (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(76, 175, 80, 0.85)')
                              : kpiData.riskDisease.change > 0
                              ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(244, 67, 54, 0.85)')
                              : (darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)')
                          }
                        }}
                      />
                      
                      {/* Diseases Chip - Green ▼ for decrease (positive/good), Red ▲ for increase (negative/bad) */}
                      <Chip
                        icon={kpiData.diseases.change < 0 ? (
                          <ArrowDownward sx={{ fontSize: 10 }} />
                        ) : kpiData.diseases.change > 0 ? (
                          <ArrowUpward sx={{ fontSize: 10 }} />
                        ) : null}
                        label={kpiData.diseases.value}
                        size="small"
                        sx={{
                          height: 22,
                          fontSize: 10,
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 400,
                          bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                          color: kpiData.diseases.change < 0
                            ? (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(76, 175, 80, 0.85)')
                            : kpiData.diseases.change > 0
                            ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(244, 67, 54, 0.85)')
                            : (darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'),
                          border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
                          borderRadius: 1,
                          '& .MuiChip-icon': {
                            marginLeft: '4px',
                            marginRight: '-2px',
                            fontSize: 10,
                            color: kpiData.diseases.change < 0
                              ? (darkMode ? 'rgba(76, 175, 80, 0.95)' : 'rgba(76, 175, 80, 0.85)')
                              : kpiData.diseases.change > 0
                              ? (darkMode ? 'rgba(244, 67, 54, 0.95)' : 'rgba(244, 67, 54, 0.85)')
                              : (darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)')
                          }
                        }}
                      />
                    </Box>
                  )}
                </Box>
              </MenuItem>
            );
          })
        )}
      </Select>
    </FormControl>
  );
}
