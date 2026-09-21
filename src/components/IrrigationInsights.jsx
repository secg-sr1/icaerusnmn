import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  LinearProgress,
  Chip,
  Alert
} from '@mui/material';
import {
  WaterDropOutlined as WaterIcon,
  ScheduleOutlined as ScheduleIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { getIrrigationRecommendations } from '../utils/insightsUtils';
import api from '../services/api';

export default function IrrigationInsights({ darkMode = false }) {
  const [sensorData, setSensorData] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchSensorData = async () => {
      try {
        // Using the same sensor data source as report charts (SoilTemperatureChartB, SoilMoistureChartB, etc.)
        // Asset ID: 6fea8482-2720-45c8-b605-d3a9440116fe
        const response = await api.get('/assets/6fea8482-2720-45c8-b605-d3a9440116fe.json');
        if (response.data && response.data.length > 0 && dateChange) {
          // Filter sensor data by the selected date to ensure recommendations are date-specific
          const dateForComparison = dateChange.split('T')[0]; // Get YYYY-MM-DD format
          const matchingData = response.data.find(item => {
            const itemDate = item.date ? item.date.split('T')[0] : null;
            return itemDate === dateForComparison;
          });
          
          // If exact date match not found, use the closest date
          let selectedData = matchingData;
          if (!selectedData) {
            const sortedData = [...response.data].sort((a, b) => {
              const dateA = a.date ? new Date(a.date) : new Date(0);
              const dateB = b.date ? new Date(b.date) : new Date(0);
              return dateB - dateA;
            });
            
            const selectedDate = new Date(dateChange);
            let closest = sortedData[0];
            let minDiff = Math.abs(new Date(closest.date || 0) - selectedDate);
            
            for (const item of sortedData) {
              if (item.date) {
                const diff = Math.abs(new Date(item.date) - selectedDate);
                if (diff < minDiff) {
                  minDiff = diff;
                  closest = item;
                }
              }
            }
            selectedData = closest;
          }
          
          const values = selectedData.values || selectedData;
          setSensorData(values);
          
          const irrigation = getIrrigationRecommendations(
            values['soil-moisture'],
            values['soil-temperature'],
            values['air-temperature'],
            values['sunlight']
          );
          setRecommendations(irrigation);
        }
      } catch (error) {
        console.error('Error fetching sensor data:', error);
      }
    };

    if (dateChange) {
      fetchSensorData();
    }
  }, [dateChange]);

  const getMoistureStatus = (moisture) => {
    if (moisture < 20) return { status: 'Critical', color: '#F44336', urgency: 'high' };
    if (moisture < 30) return { status: 'Low', color: '#FF9800', urgency: 'medium' };
    if (moisture >= 30 && moisture <= 60) return { status: 'Optimal', color: '#4CAF50', urgency: 'low' };
    if (moisture > 60) return { status: 'High', color: '#2196F3', urgency: 'medium' };
    return { status: 'Unknown', color: '#757575', urgency: 'low' };
  };

  const calculateMoistureProgress = (moisture) => {
    // Optimal range is 30-60%
    if (moisture < 30) return (moisture / 30) * 50; // 0-50% of progress bar
    if (moisture <= 60) return 50 + ((moisture - 30) / 30) * 50; // 50-100% of progress bar
    return 100;
  };

  if (!sensorData) {
    return (
      <Card sx={{
        bgcolor: 'transparent',
        border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
        borderRadius: 1,
        boxShadow: 'none'
      }}>
        <CardContent sx={{ p: 2.5 }}>
          <Typography variant="body2" sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 300,
            color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
            fontSize: '0.85rem'
          }}>
            Loading...
          </Typography>
        </CardContent>
      </Card>
    );
  }

  const moistureStatus = getMoistureStatus(sensorData['soil-moisture'] || 0);
  const moistureProgress = calculateMoistureProgress(sensorData['soil-moisture'] || 0);

  return (
    <Card sx={{
      bgcolor: 'transparent',
      border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
      borderRadius: 1,
      boxShadow: 'none'
    }}>
      <CardContent sx={{ p: 2.5 }}>
        <Typography variant="subtitle2" sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
          mb: 2.5,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          fontSize: '0.75rem'
        }}>
          Irrigation & Water Management
        </Typography>

        <Grid container spacing={1.5} sx={{ alignItems: 'stretch' }}>
          {/* Soil Moisture Status */}
          <Grid item xs={12} md={6}>
            <Box sx={{
              p: 1.5,
              borderRadius: 0.5,
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
              border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
              borderLeft: `2px solid ${moistureStatus.color}`,
              height: '100%',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Typography variant="body2" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                  fontSize: '0.8rem'
                }}>
                  Soil Moisture
                </Typography>
                <Chip
                  label={moistureStatus.status}
                  size="small"
                  sx={{
                    bgcolor: 'transparent',
                    color: moistureStatus.color,
                    fontSize: 9,
                    height: 18,
                    fontWeight: 300,
                    border: `1px solid ${moistureStatus.color}40`,
                    borderRadius: 0.5
                  }}
                />
              </Box>
              
              <Typography variant="h6" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 400,
                color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                mb: 1.5,
                fontSize: '1.1rem'
              }}>
                {(sensorData['soil-moisture'] || 0).toFixed(1)}%
              </Typography>
              
              <Box sx={{ mb: 1 }}>
                <LinearProgress
                  variant="determinate"
                  value={moistureProgress}
                  sx={{
                    height: 2,
                    borderRadius: 0,
                    bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: moistureStatus.color
                    }
                  }}
                />
              </Box>
              
              <Typography variant="caption" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                fontSize: '0.7rem'
              }}>
                30-60% optimal
              </Typography>
            </Box>
          </Grid>

          {/* Environmental Factors */}
          <Grid item xs={12} md={6}>
            <Box sx={{
              p: 1.5,
              borderRadius: 0.5,
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
              border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
              height: '100%',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <Typography variant="body2" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                mb: 1.5,
                fontSize: '0.8rem'
              }}>
                Environmental Factors
              </Typography>
              
              <Grid container spacing={1.5} sx={{ flexGrow: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                    mb: 0.5,
                    display: 'block',
                    fontSize: '0.7rem'
                  }}>
                    Air Temp
                  </Typography>
                  <Typography variant="body1" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 400,
                    color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                    fontSize: '0.95rem'
                  }}>
                    {(sensorData['air-temperature'] || 0).toFixed(1)}°C
                  </Typography>
                </Grid>
                
                <Grid item xs={6}>
                  <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                    mb: 0.5,
                    display: 'block',
                    fontSize: '0.7rem'
                  }}>
                    Soil Temp
                  </Typography>
                  <Typography variant="body1" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 400,
                    color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                    fontSize: '0.95rem'
                  }}>
                    {(sensorData['soil-temperature'] || 0).toFixed(1)}°C
                  </Typography>
                </Grid>
              </Grid>
              
              {/* Spacer to match Soil Moisture box structure */}
              <Box sx={{ flexGrow: 1 }} />
            </Box>
          </Grid>

          {/* Recommendations */}
          {recommendations && recommendations.recommendations.length > 0 && (
            <Grid item xs={12}>
              <Box sx={{
                p: 1.5,
                borderLeft: `2px solid ${recommendations.overallUrgency === 'high' ? '#d32f2f' : recommendations.overallUrgency === 'medium' ? '#ed6c02' : '#0288d1'}`,
                bgcolor: darkMode ? 'rgba(33, 150, 243, 0.03)' : 'rgba(33, 150, 243, 0.02)',
                borderRadius: 0.5
              }}>
                <Typography variant="subtitle2" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 400,
                  mb: 1,
                  fontSize: '0.85rem',
                  color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)'
                }}>
                  Irrigation Recommendation
                </Typography>
                {recommendations.recommendations.map((rec, idx) => (
                  <Typography key={idx} variant="body2" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    mb: 0.5,
                    fontSize: '0.8rem',
                    color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)'
                  }}>
                    {rec.message} — {rec.action}
                  </Typography>
                ))}
              </Box>
            </Grid>
          )}
        </Grid>
        <Typography variant="caption" sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          color: darkMode ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)',
          fontSize: '0.65rem',
          mt: 2,
          display: 'block',
          lineHeight: 1.4
        }}>
          Soil moisture status and irrigation recommendations based on environmental factors.
        </Typography>
      </CardContent>
    </Card>
  );
}
