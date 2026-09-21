import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel
} from '@mui/material';
import {
  CompareArrowsOutlined as CompareIcon,
  TrendingUpOutlined as UpIcon,
  TrendingDownOutlined as DownIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { getKPIData } from '../utils/kpiUtils';
import api from '../services/api';
import { parseISO } from 'date-fns';

export default function ComparativeAnalysis({ darkMode = false }) {
  const [dates, setDates] = useState([]);
  const [selectedComparisonDate, setSelectedComparisonDate] = useState('');
  const [comparison, setComparison] = useState(null);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchDates = async () => {
      try {
        const response = await api.get('/items/icaerus_flights');
        const flightDates = response.data.data.map(flight => flight.date_flight);
        const uniqueDates = [...new Set(flightDates)].sort((a, b) => {
          const dateA = parseISO(a);
          const dateB = parseISO(b);
          return dateB - dateA;
        });
        setDates(uniqueDates);
        
        // Set default comparison date (previous date)
        if (uniqueDates.length > 1 && dateChange) {
          const currentIndex = uniqueDates.indexOf(dateChange);
          if (currentIndex > 0) {
            setSelectedComparisonDate(uniqueDates[currentIndex - 1]);
          }
        }
      } catch (error) {
        console.error('Error fetching dates:', error);
      }
    };
    fetchDates();
  }, [dateChange]);

  useEffect(() => {
    if (dateChange && selectedComparisonDate) {
      const currentKPI = getKPIData(dateChange);
      const comparisonKPI = getKPIData(selectedComparisonDate);
      
        // Using the same KPI data calculation as DateSelector and RightBar components
        // This matches the data used in the report charts
        if (currentKPI && comparisonKPI) {
          setComparison({
            healthiness: {
              current: currentKPI.healthiness.value,
              previous: comparisonKPI.healthiness.value,
              change: currentKPI.healthiness.value - comparisonKPI.healthiness.value,
              changePercent: ((currentKPI.healthiness.value - comparisonKPI.healthiness.value) / comparisonKPI.healthiness.value * 100).toFixed(1)
            },
            riskDisease: {
              current: currentKPI.riskDisease.value,
              previous: comparisonKPI.riskDisease.value,
              change: currentKPI.riskDisease.value - comparisonKPI.riskDisease.value,
              changePercent: ((currentKPI.riskDisease.value - comparisonKPI.riskDisease.value) / comparisonKPI.riskDisease.value * 100).toFixed(1)
            },
            diseases: {
              current: currentKPI.diseases.value,
              previous: comparisonKPI.diseases.value,
              change: currentKPI.diseases.value - comparisonKPI.diseases.value,
              changePercent: ((currentKPI.diseases.value - comparisonKPI.diseases.value) / comparisonKPI.diseases.value * 100).toFixed(1)
            }
          });
        }
    }
  }, [dateChange, selectedComparisonDate]);

  const formatDate = (dateString) => {
    try {
      const date = parseISO(dateString);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateString;
    }
  };

  const getChangeColor = (change, isHealthiness = false) => {
    if (darkMode) {
      if (isHealthiness) {
        return change > 0 ? 'rgba(76, 175, 80, 0.9)' : change < 0 ? 'rgba(244, 67, 54, 0.9)' : 'rgba(255, 255, 255, 0.5)';
      } else {
        return change < 0 ? 'rgba(76, 175, 80, 0.9)' : change > 0 ? 'rgba(244, 67, 54, 0.9)' : 'rgba(255, 255, 255, 0.5)';
      }
    }
    if (isHealthiness) {
      return change > 0 ? '#4CAF50' : change < 0 ? '#F44336' : '#757575';
    } else {
      return change < 0 ? '#4CAF50' : change > 0 ? '#F44336' : '#757575';
    }
  };

  return (
    <Card sx={{
      bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.5)',
      border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
      borderRadius: 3
    }}>
      <CardContent>
        <Typography variant="subtitle2" sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
          mb: 2.5,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          fontSize: '0.75rem'
        }}>
          Comparative Analysis
        </Typography>

        <FormControl fullWidth sx={{ mb: 3 }}>
          <InputLabel sx={{
            fontFamily: 'Manrope, sans-serif',
            color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)'
          }}>
            Compare with
          </InputLabel>
          <Select
            value={selectedComparisonDate}
            onChange={(e) => setSelectedComparisonDate(e.target.value)}
            label="Compare with"
            sx={{
              fontFamily: 'Manrope, sans-serif',
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
              color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)'
            }}
          >
            {dates.filter(d => d !== dateChange).map((date) => (
              <MenuItem key={date} value={date} sx={{ fontFamily: 'Manrope, sans-serif' }}>
                {formatDate(date)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {comparison ? (
          <Grid container spacing={2}>
            {[
              { key: 'healthiness', label: 'Healthiness', isHealthiness: true },
              { key: 'riskDisease', label: 'Disease Risk', isHealthiness: false },
              { key: 'diseases', label: 'Disease Count', isHealthiness: false }
            ].map((metric) => {
              const data = comparison[metric.key];
              const changeColor = getChangeColor(data.change, metric.isHealthiness);
              const isPositive = metric.isHealthiness ? data.change > 0 : data.change < 0;
              
              return (
                <Grid item xs={12} sm={4} key={metric.key}>
                  <Box sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: darkMode ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                    border: `1px solid ${changeColor}40`
                  }}>
                    <Typography variant="subtitle2" sx={{
                      fontFamily: 'Manrope, sans-serif',
                      fontWeight: 500,
                      color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)',
                      mb: 1.5
                    }}>
                      {metric.label}
                    </Typography>
                    
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Typography variant="h5" sx={{
                        fontFamily: 'Manrope, sans-serif',
                        fontWeight: 600,
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)'
                      }}>
                        {data.current}{metric.key === 'diseases' ? '' : '%'}
                      </Typography>
                      <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        color: changeColor,
                        '& svg': {
                          fontSize: '0.85rem',
                          strokeWidth: 0.5
                        }
                      }}>
                        {isPositive ? <UpIcon /> : data.change < 0 ? <DownIcon /> : null}
                        <Typography variant="body2" sx={{
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 300,
                          color: changeColor,
                          ml: 0.5,
                          fontSize: '0.75rem'
                        }}>
                          {data.change > 0 ? '+' : ''}{data.changePercent}%
                        </Typography>
                      </Box>
                    </Box>
                    
                    <Typography variant="caption" sx={{
                      fontFamily: 'Manrope, sans-serif',
                      color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)'
                    }}>
                      Previous: {data.previous}{metric.key === 'diseases' ? '' : '%'}
                    </Typography>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        ) : (
          <Typography variant="body2" sx={{
            fontFamily: 'Manrope, sans-serif',
            color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)'
          }}>
            Select a date to compare
          </Typography>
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
          Comparison of current metrics with a selected previous date.
        </Typography>
      </CardContent>
    </Card>
  );
}
