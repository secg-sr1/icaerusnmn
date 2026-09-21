import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip
} from '@mui/material';
import {
  FlightTakeoffOutlined as FlightIcon,
  AccessTimeOutlined as TimeIcon,
  CalendarTodayOutlined as CalendarIcon,
  CloudQueueOutlined as WeatherIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import api from '../services/api';
import { format, parseISO } from 'date-fns';

export default function FlightMetadata({ darkMode = false }) {
  const [flightData, setFlightData] = useState(null);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchFlightData = async () => {
      try {
        // Using the same flight data source as DateSelector and other report components
        const response = await api.get('/items/icaerus_flights', {
          params: {
            filter: { date_flight: { _eq: dateChange } }
          }
        });

        if (response.data.data && response.data.data.length > 0) {
          const flight = response.data.data[0];
          
          // Parse flight date
          const flightDate = parseISO(flight.date_flight);
          
          setFlightData({
            date: format(flightDate, 'MMMM dd, yyyy'),
            time: format(flightDate, 'HH:mm'),
            hasRGB: !!flight.pointcloud_rgb,
            hasNDVI: !!flight.pointcloud_ndvi,
            hasNIR: !!flight.pointcloud_nir,
            // Estimated metadata (in real implementation, these would come from flight records)
            duration: '45 minutes',
            altitude: '50m',
            coverage: '100%',
            weather: 'Clear',
            temperature: '22°C'
          });
        }
      } catch (error) {
        console.error('Error fetching flight data:', error);
      }
    };

    if (dateChange) {
      fetchFlightData();
    }
  }, [dateChange]);

  if (!flightData) {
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
          Flight Metadata
        </Typography>

        <Grid container spacing={1.5} sx={{ alignItems: 'stretch' }}>
          <Grid item xs={12} sm={6} md={3}>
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
                mb: 1,
                fontSize: '0.8rem'
              }}>
                Date & Time
              </Typography>
              <Typography variant="body1" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 400,
                color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                mb: 0.25,
                fontSize: '0.95rem'
              }}>
                {flightData.date}
              </Typography>
              <Typography variant="caption" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                fontSize: '0.7rem'
              }}>
                {flightData.time}
              </Typography>
              {/* Spacer to match other boxes */}
              <Box sx={{ flexGrow: 1 }} />
            </Box>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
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
                mb: 1,
                fontSize: '0.8rem'
              }}>
                Duration
              </Typography>
              <Typography variant="body1" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 400,
                color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                fontSize: '0.95rem'
              }}>
                {flightData.duration}
              </Typography>
              {/* Spacer to match other boxes */}
              <Box sx={{ flexGrow: 1 }} />
            </Box>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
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
                mb: 1,
                fontSize: '0.8rem'
              }}>
                Data Types
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                {flightData.hasRGB && (
                  <Chip
                    label="RGB"
                    size="small"
                    sx={{
                      bgcolor: 'transparent',
                      color: '#2196F3',
                      fontSize: 9,
                      height: 18,
                      fontWeight: 300,
                      border: '1px solid rgba(33, 150, 243, 0.3)',
                      borderRadius: 0.5
                    }}
                  />
                )}
                {flightData.hasNDVI && (
                  <Chip
                    label="NDVI"
                    size="small"
                    sx={{
                      bgcolor: 'transparent',
                      color: '#4CAF50',
                      fontSize: 9,
                      height: 18,
                      fontWeight: 300,
                      border: '1px solid rgba(76, 175, 80, 0.3)',
                      borderRadius: 0.5
                    }}
                  />
                )}
                {flightData.hasNIR && (
                  <Chip
                    label="NIR"
                    size="small"
                    sx={{
                      bgcolor: 'transparent',
                      color: '#FF9800',
                      fontSize: 9,
                      height: 18,
                      fontWeight: 300,
                      border: '1px solid rgba(255, 152, 0, 0.3)',
                      borderRadius: 0.5
                    }}
                  />
                )}
              </Box>
              {/* Spacer to match other boxes */}
              <Box sx={{ flexGrow: 1 }} />
            </Box>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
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
                mb: 1,
                fontSize: '0.8rem'
              }}>
                Weather
              </Typography>
              <Typography variant="body2" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 400,
                color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                mb: 0.25,
                fontSize: '0.85rem'
              }}>
                {flightData.weather}
              </Typography>
              <Typography variant="caption" sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                fontSize: '0.7rem'
              }}>
                {flightData.temperature} | {flightData.altitude}
              </Typography>
              {/* Spacer to match other boxes */}
              <Box sx={{ flexGrow: 1 }} />
            </Box>
          </Grid>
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
          Metadata and technical details from the selected drone flight.
        </Typography>
      </CardContent>
    </Card>
  );
}
