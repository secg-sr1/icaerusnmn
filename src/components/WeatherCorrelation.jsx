import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  LinearProgress,
  Chip
} from '@mui/material';
import {
  ThermostatOutlined as TempIcon,
  WaterDropOutlined as MoistureIcon,
  WbSunnyOutlined as SunIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import api from '../services/api';
import { getKPIData } from '../utils/kpiUtils';

export default function WeatherCorrelation({ darkMode = false }) {
  const [sensorData, setSensorData] = useState(null);
  const [correlations, setCorrelations] = useState([]);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchSensorData = async () => {
      try {
        // Using the same sensor data source as report charts (TemperatureChartB, SoilTemperatureChartB, etc.)
        // Asset ID: 6fea8482-2720-45c8-b605-d3a9440116fe
        const response = await api.get('/assets/6fea8482-2720-45c8-b605-d3a9440116fe.json');
        if (response.data && response.data.length > 0 && dateChange) {
          // Filter sensor data by the selected date to ensure correlations are date-specific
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
          
          // Using the same KPI data calculation as DateSelector and RightBar components
          // Calculate correlations with health metrics
          const kpiData = getKPIData(dateChange);
          if (kpiData) {
            const newCorrelations = [
              {
                metric: 'Soil Moisture',
                value: values['soil-moisture'] || 0,
                optimalRange: { min: 30, max: 60 },
                healthImpact: kpiData.healthiness.value,
                icon: <MoistureIcon />,
                color: '#2196F3'
              },
              {
                metric: 'Air Temperature',
                value: values['air-temperature'] || 0,
                optimalRange: { min: 18, max: 25 },
                healthImpact: kpiData.healthiness.value,
                icon: <TempIcon />,
                color: '#FF9800'
              },
              {
                metric: 'Soil Temperature',
                value: values['soil-temperature'] || 0,
                optimalRange: { min: 15, max: 22 },
                healthImpact: kpiData.healthiness.value,
                icon: <TempIcon />,
                color: '#F44336'
              },
              {
                metric: 'Sunlight',
                value: values['sunlight'] || 0,
                optimalRange: { min: 0.5, max: 1.0 },
                healthImpact: kpiData.healthiness.value,
                icon: <SunIcon />,
                color: '#FFC107'
              }
            ];
            setCorrelations(newCorrelations);
          }
        }
      } catch (error) {
        console.error('Error fetching sensor data:', error);
      }
    };

    if (dateChange) {
      fetchSensorData();
    }
  }, [dateChange]);

  const getStatus = (value, optimalRange) => {
    if (value >= optimalRange.min && value <= optimalRange.max) return 'optimal';
    if (value < optimalRange.min) return 'low';
    return 'high';
  };

  const getStatusColor = (status) => {
    if (darkMode) {
      return status === 'optimal' ? 'rgba(76, 175, 80, 0.9)' :
             status === 'low' ? 'rgba(255, 152, 0, 0.9)' :
             'rgba(244, 67, 54, 0.9)';
    }
    return status === 'optimal' ? '#4CAF50' :
           status === 'low' ? '#FF9800' :
           '#F44336';
  };

  const calculateProgress = (value, optimalRange) => {
    const range = optimalRange.max - optimalRange.min;
    const center = (optimalRange.min + optimalRange.max) / 2;
    const distance = Math.abs(value - center);
    return Math.max(0, Math.min(100, ((range - distance) / range) * 100));
  };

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
          Environmental Conditions
        </Typography>

        {correlations.length === 0 ? (
          <Typography variant="body2" sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 300,
            color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
            fontSize: '0.85rem'
          }}>
            Loading...
          </Typography>
        ) : (
          <Grid container spacing={1.5}>
            {correlations.map((correlation, idx) => {
              const status = getStatus(correlation.value, correlation.optimalRange);
              const progress = calculateProgress(correlation.value, correlation.optimalRange);
              
              return (
                <Grid item xs={12} sm={6} key={idx}>
                  <Box sx={{
                    p: 1.5,
                    borderRadius: 0.5,
                    bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
                    border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)'
                  }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                        <Box sx={{ 
                          color: correlation.color,
                          display: 'flex',
                          alignItems: 'center',
                          '& svg': {
                            fontSize: '0.9rem',
                            strokeWidth: 0.5
                          }
                        }}>
                          {correlation.icon}
                        </Box>
                        <Typography variant="body2" sx={{
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 300,
                          color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                          fontSize: '0.8rem'
                        }}>
                          {correlation.metric}
                        </Typography>
                      </Box>
                      <Chip
                        label={status}
                        size="small"
                        sx={{
                          bgcolor: 'transparent',
                          color: getStatusColor(status),
                          fontSize: 9,
                          height: 18,
                          fontWeight: 300,
                          border: `1px solid ${getStatusColor(status)}40`,
                          borderRadius: 0.5
                        }}
                      />
                    </Box>
                    
                    <Typography variant="h6" sx={{
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 400,
                      color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                      mb: 1,
                      fontSize: '1.1rem'
                    }}>
                      {correlation.metric === 'Sunlight' 
                        ? correlation.value.toFixed(2)
                        : correlation.value.toFixed(1)}
                      {correlation.metric.includes('Temperature') ? '°C' : 
                       correlation.metric.includes('Moisture') ? '%' : ''}
                    </Typography>
                    
                    <Box sx={{ mb: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={progress}
                        sx={{
                          height: 2,
                          borderRadius: 0,
                          bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: getStatusColor(status)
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
                      {correlation.optimalRange.min} - {correlation.optimalRange.max}
                      {correlation.metric.includes('Temperature') ? '°C' : '%'}
                    </Typography>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        )}
        <Typography variant="caption" sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          color: darkMode ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)',
          fontSize: '0.65rem',
          mt: 2,
          display: 'block',
          lineHeight: 1.4
        }}>
          Environmental conditions and their correlation with crop health metrics.
        </Typography>
      </CardContent>
    </Card>
  );
}
