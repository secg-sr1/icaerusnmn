import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip
} from '@mui/material';
import {
  TrendingUpOutlined as TrendingUpIcon,
  TrendingDownOutlined as TrendingDownIcon,
  TrendingFlatOutlined as TrendingFlatIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { calculateTrend, calculateGrowthRate } from '../utils/insightsUtils';
import { getKPIData } from '../utils/kpiUtils';
import api from '../services/api';
import { parseISO, differenceInDays } from 'date-fns';

export default function TrendAnalysis({ darkMode = false }) {
  const [trends, setTrends] = useState([]);
  const [growthRate, setGrowthRate] = useState(null);
  const dateChange = useStore(state => state.dateChange);
  const [dates, setDates] = useState([]);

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
      if (currentIndex > 0) {
        const currentDate = dates[currentIndex];
        const previousDate = dates[currentIndex - 1];
        
        // Using the same KPI data calculation as DateSelector and RightBar components
        // This matches the data used in the report charts
        const currentKPI = getKPIData(currentDate);
        const previousKPI = getKPIData(previousDate);
        
        if (currentKPI && previousKPI) {
          const healthTrend = calculateTrend(currentKPI.healthiness.value, previousKPI.healthiness.value);
          const diseaseTrend = calculateTrend(currentKPI.riskDisease.value, previousKPI.riskDisease.value);
          const diseaseCountTrend = calculateTrend(currentKPI.diseases.value, previousKPI.diseases.value);
          
          setTrends([
            {
              metric: 'Healthiness',
              current: currentKPI.healthiness.value,
              previous: previousKPI.healthiness.value,
              trend: healthTrend,
              unit: '%',
              color: '#4CAF50'
            },
            {
              metric: 'Disease Risk',
              current: currentKPI.riskDisease.value,
              previous: previousKPI.riskDisease.value,
              trend: diseaseTrend,
              unit: '%',
              color: '#F44336'
            },
            {
              metric: 'Disease Count',
              current: currentKPI.diseases.value,
              previous: previousKPI.diseases.value,
              trend: diseaseCountTrend,
              unit: '',
              color: '#FF9800'
            }
          ]);
        }
      }
      
      // Calculate growth rate using the same data structure as PlantHeightChart
      // This matches the data used in the report charts (same as src/charts/PlantHeightChart.jsx)
      const heightData = [
        { date: '2023-04-21', height: 1.68 },
        { date: '2023-04-28', height: 1.17 },
        { date: '2023-05-05', height: 0.83 },
        { date: '2023-05-18', height: 1.98 },
        { date: '2023-05-26', height: 0.75 },
        { date: '2023-06-09', height: 1.03 },
        { date: '2023-07-28', height: 1.72 }
      ];
      const heights = heightData.map(h => h.height);
      const heightDates = heightData.map(h => h.date);
      const rate = calculateGrowthRate(heights, heightDates);
      setGrowthRate(rate);
    }
  }, [dateChange, dates]);

  const getTrendIcon = (direction) => {
    const iconStyle = { fontSize: '0.85rem', strokeWidth: 0.5 };
    if (direction === 'increasing') return <TrendingUpIcon sx={iconStyle} />;
    if (direction === 'decreasing') return <TrendingDownIcon sx={iconStyle} />;
    return <TrendingFlatIcon sx={iconStyle} />;
  };

  const getTrendColor = (direction, metric) => {
    if (darkMode) {
      if (metric === 'Healthiness') {
        return direction === 'increasing' ? 'rgba(76, 175, 80, 0.9)' :
               direction === 'decreasing' ? 'rgba(244, 67, 54, 0.9)' :
               'rgba(255, 255, 255, 0.5)';
      } else {
        return direction === 'decreasing' ? 'rgba(76, 175, 80, 0.9)' :
               direction === 'increasing' ? 'rgba(244, 67, 54, 0.9)' :
               'rgba(255, 255, 255, 0.5)';
      }
    }
    if (metric === 'Healthiness') {
      return direction === 'increasing' ? '#4CAF50' :
             direction === 'decreasing' ? '#F44336' :
             '#757575';
    } else {
      return direction === 'decreasing' ? '#4CAF50' :
             direction === 'increasing' ? '#F44336' :
             '#757575';
    }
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
          Trends
        </Typography>

        {trends.length === 0 ? (
          <Typography variant="body2" sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 300,
            color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
            fontSize: '0.85rem'
          }}>
            Insufficient data
          </Typography>
        ) : (
          <Grid container spacing={1.5} sx={{ alignItems: 'stretch' }}>
            {trends.map((trend, idx) => (
              <Grid item xs={12} sm={6} md={3} key={idx}>
                <Box sx={{
                  p: 1.5,
                  borderRadius: 0.5,
                  bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
                  border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: '100px'
                }}>
                  <Typography variant="body2" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                    mb: 1,
                    fontSize: '0.8rem'
                  }}>
                    {trend.metric}
                  </Typography>
                  
                  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.5 }}>
                    <Typography variant="h6" sx={{
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 400,
                      color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                      fontSize: '1.1rem'
                    }}>
                      {trend.current}{trend.unit}
                    </Typography>
                    <Box sx={{
                      color: getTrendColor(trend.trend.direction, trend.metric),
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.25
                    }}>
                      {getTrendIcon(trend.trend.direction)}
                      <Typography variant="caption" sx={{
                        fontFamily: 'Manrope, sans-serif',
                        fontWeight: 300,
                        color: getTrendColor(trend.trend.direction, trend.metric),
                        fontSize: '0.7rem'
                      }}>
                        {trend.trend.percentChange}%
                      </Typography>
                    </Box>
                  </Box>
                  
                  <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                    fontSize: '0.7rem'
                  }}>
                    {trend.previous}{trend.unit}
                  </Typography>
                </Box>
              </Grid>
            ))}
            
            {growthRate !== null && (
              <Grid item xs={12} sm={6} md={3}>
                <Box sx={{
                  p: 1.5,
                  borderRadius: 0.5,
                  bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
                  border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: '100px'
                }}>
                  <Typography variant="body2" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                    mb: 1,
                    fontSize: '0.8rem'
                  }}>
                    Growth Rate
                  </Typography>
                  
                  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.5 }}>
                    <Typography variant="h6" sx={{
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 400,
                      color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                      fontSize: '1.1rem'
                    }}>
                      {growthRate > 0 ? '+' : ''}{growthRate.toFixed(2)}
                    </Typography>
                    <Typography variant="caption" sx={{
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 300,
                      color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                      fontSize: '0.7rem'
                    }}>
                      m/week
                    </Typography>
                  </Box>
                  
                  <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                    fontSize: '0.7rem',
                    visibility: 'hidden'
                  }}>
                    &nbsp;
                  </Typography>
                </Box>
              </Grid>
            )}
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
          Historical trends and growth rate analysis based on flight data.
        </Typography>
      </CardContent>
    </Card>
  );
}
