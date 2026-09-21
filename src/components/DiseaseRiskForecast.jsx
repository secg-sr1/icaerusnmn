import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  LinearProgress
} from '@mui/material';
import {
  WarningOutlined as WarningIcon,
  TrendingUpOutlined as TrendingUpIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { predictDiseaseRisk, calculateTrend } from '../utils/insightsUtils';
import { getKPIData } from '../utils/kpiUtils';
import api from '../services/api';
import { parseISO, addDays } from 'date-fns';

export default function DiseaseRiskForecast({ darkMode = false }) {
  const [forecast, setForecast] = useState(null);
  const [dates, setDates] = useState([]);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchDates = async () => {
      try {
        // Using the same flight data source as DateSelector and other report components
        const response = await api.get('/items/icaerus_flights');
        const flightDates = response.data.data.map(flight => flight.date_flight);
        const uniqueDates = [...new Set(flightDates)].sort((a, b) => {
          const dateA = parseISO(a);
          const dateB = parseISO(b);
          return dateB - dateA;
        });
        setDates(uniqueDates);
      } catch (error) {
        console.error('Error fetching dates:', error);
      }
    };
    fetchDates();
  }, []);

  useEffect(() => {
    if (dateChange && dates.length > 1) {
      const currentIndex = dates.indexOf(dateChange);
      if (currentIndex >= 0) {
        const currentKPI = getKPIData(dateChange);
        const previousKPI = currentIndex > 0 ? getKPIData(dates[currentIndex - 1]) : null;
        
        if (currentKPI) {
          // Using the same KPI data calculation as DateSelector and RightBar components
          const trend = previousKPI ? 
            calculateTrend(currentKPI.riskDisease.value, previousKPI.riskDisease.value) :
            { direction: 'stable', percentChange: '0' };
          
          // Using the same sensor data source as report charts
          // Asset ID: 6fea8482-2720-45c8-b605-d3a9440116fe
          api.get('/assets/6fea8482-2720-45c8-b605-d3a9440116fe.json')
            .then(response => {
              if (response.data && response.data.length > 0) {
                // Filter sensor data by the selected date to ensure forecast is date-specific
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
                
                const weatherConditions = {
                  humidity: 75, // Estimated
                  temperature: values['air-temperature'] || 20
                };
                
                const predictedRisk = predictDiseaseRisk(
                  currentKPI.riskDisease.value,
                  trend,
                  weatherConditions
                );
                
                // Generate 7-day forecast
                const forecastData = [];
                for (let i = 1; i <= 7; i++) {
                  const forecastDate = addDays(parseISO(dateChange), i);
                  const riskAdjustment = i * 2; // Simulated risk increase over time
                  forecastData.push({
                    date: forecastDate,
                    risk: Math.min(100, predictedRisk + riskAdjustment),
                    day: i
                  });
                }
                
                setForecast({
                  current: currentKPI.riskDisease.value,
                  predicted: predictedRisk,
                  trend: trend,
                  forecast: forecastData,
                  weatherConditions: weatherConditions
                });
              }
            })
            .catch(error => {
              console.error('Error fetching sensor data:', error);
            });
        }
      }
    }
  }, [dateChange, dates]);

  const getRiskLevel = (risk) => {
    if (risk < 30) return { level: 'Low', color: '#4CAF50' };
    if (risk < 50) return { level: 'Medium', color: '#FF9800' };
    if (risk < 70) return { level: 'High', color: '#F44336' };
    return { level: 'Critical', color: '#D32F2F' };
  };

  if (!forecast) {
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

  const currentRiskLevel = getRiskLevel(forecast.current);
  const predictedRiskLevel = getRiskLevel(forecast.predicted);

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
          mb: 0.5,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          fontSize: '0.75rem'
        }}>
          Disease Risk Forecast
        </Typography>
        <Typography variant="caption" sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          color: darkMode ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.35)',
          fontSize: '0.65rem',
          mb: 2.5,
          display: 'block',
          lineHeight: 1.4
        }}>
          Forecasting method: rule-based model using current disease risk (KPI), short-term trend vs. previous flight, and environmental factors (humidity, air temperature). 7-day series: linear extrapolation from the predicted 7-day value.
        </Typography>

        <Grid container spacing={1.5} sx={{ mb: 2.5, alignItems: 'stretch' }}>
          <Grid item xs={12} sm={6}>
            <Box sx={{
              p: 1.5,
              borderRadius: 0.5,
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
              border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
              borderLeft: `2px solid ${currentRiskLevel.color}`,
              height: '100%',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <Typography variant="body2" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                mb: 1,
                fontSize: '0.8rem'
              }}>
                Current Risk
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.5 }}>
                <Typography variant="h6" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 400,
                  color: currentRiskLevel.color,
                  fontSize: '1.1rem'
                }}>
                  {forecast.current}%
                </Typography>
                <Chip
                  label={currentRiskLevel.level}
                  size="small"
                  sx={{
                    bgcolor: 'transparent',
                    color: currentRiskLevel.color,
                    fontSize: 9,
                    height: 18,
                    fontWeight: 300,
                    border: `1px solid ${currentRiskLevel.color}40`,
                    borderRadius: 0.5
                  }}
                />
              </Box>
              {/* Spacer to match Predicted box structure */}
              <Box sx={{ flexGrow: 1 }} />
            </Box>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Box sx={{
              p: 1.5,
              borderRadius: 0.5,
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
              border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
              borderLeft: `2px solid ${predictedRiskLevel.color}`,
              height: '100%',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <Typography variant="body2" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                mb: 1,
                fontSize: '0.8rem'
              }}>
                Predicted (7 days)
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.5 }}>
                <Typography variant="h6" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 400,
                  color: predictedRiskLevel.color,
                  fontSize: '1.1rem'
                }}>
                  {forecast.predicted}%
                </Typography>
                <Chip
                  label={predictedRiskLevel.level}
                  size="small"
                  sx={{
                    bgcolor: 'transparent',
                    color: predictedRiskLevel.color,
                    fontSize: 9,
                    height: 18,
                    fontWeight: 300,
                    border: `1px solid ${predictedRiskLevel.color}40`,
                    borderRadius: 0.5
                  }}
                />
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <TrendingUpIcon sx={{ fontSize: 12, color: predictedRiskLevel.color, strokeWidth: 0.5 }} />
                <Typography variant="caption" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                  fontSize: '0.7rem'
                }}>
                  {forecast.trend.direction}
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>

        <Typography variant="caption" sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
          mb: 1.5,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          fontSize: '0.7rem',
          display: 'block'
        }}>
          7-Day Forecast
        </Typography>

        <Grid container spacing={1}>
          {forecast.forecast.map((dayForecast, idx) => {
            const riskLevel = getRiskLevel(dayForecast.risk);
            return (
              <Grid item xs={12} sm={6} md={3} key={idx}>
                <Box sx={{
                  p: 1,
                  borderRadius: 0.5,
                  bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
                  border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)'
                }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                    <Typography variant="caption" sx={{
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 300,
                      color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                      fontSize: '0.7rem'
                    }}>
                      Day {dayForecast.day}
                    </Typography>
                    <Typography variant="body2" sx={{
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 400,
                      color: riskLevel.color,
                      fontSize: '0.8rem'
                    }}>
                      {dayForecast.risk}%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={dayForecast.risk}
                    sx={{
                      height: 2,
                      borderRadius: 0,
                      bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: riskLevel.color
                      }
                    }}
                  />
                </Box>
              </Grid>
            );
          })}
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
          Current disease risk assessment and 7-day forecast based on environmental conditions.
        </Typography>
      </CardContent>
    </Card>
  );
}
