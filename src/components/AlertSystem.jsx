import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Alert,
  AlertTitle,
  Collapse,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemIcon
} from '@mui/material';
import {
  WarningOutlined as WarningIcon,
  ErrorOutlined as ErrorIcon,
  InfoOutlined as InfoIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { generateAlerts } from '../utils/insightsUtils';
import { getKPIData } from '../utils/kpiUtils';
import api from '../services/api';

export default function AlertSystem({ darkMode = false }) {
  const [alerts, setAlerts] = useState([]);
  const [expanded, setExpanded] = useState(true);
  const [sensorData, setSensorData] = useState(null);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchSensorData = async () => {
      try {
        // Using the same sensor data source as report charts (SoilTemperatureChartB, SoilMoistureChartB, etc.)
        // Asset ID: 6fea8482-2720-45c8-b605-d3a9440116fe
        const response = await api.get('/assets/6fea8482-2720-45c8-b605-d3a9440116fe.json');
        if (response.data && response.data.length > 0 && dateChange) {
          // Filter sensor data by the selected date to ensure alerts are date-specific
          // Sensor data has a 'date' field that matches flight dates
          const dateForComparison = dateChange.split('T')[0]; // Get YYYY-MM-DD format
          const matchingData = response.data.find(item => {
            const itemDate = item.date ? item.date.split('T')[0] : null;
            return itemDate === dateForComparison;
          });
          
          // If exact date match not found, use the closest date (before or after)
          // Otherwise fall back to latest reading
          if (matchingData) {
            setSensorData(matchingData.values || matchingData);
          } else {
            // Find closest date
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
            
            setSensorData(closest.values || closest);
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

  useEffect(() => {
    if (dateChange) {
      // Using the same KPI data calculation as DateSelector and RightBar components
      // This generates deterministic data based on dates, matching the report charts
      const kpiData = getKPIData(dateChange);
      const newAlerts = generateAlerts(kpiData, sensorData, dateChange);
      setAlerts(newAlerts);
    }
  }, [dateChange, sensorData]);

  const criticalAlerts = useMemo(() => alerts.filter(a => a.severity === 'critical'), [alerts]);
  const warningAlerts = useMemo(() => alerts.filter(a => a.severity === 'warning'), [alerts]);
  const infoAlerts = useMemo(() => alerts.filter(a => a.severity === 'info'), [alerts]);

  const getSeverityColor = (severity) => {
    if (darkMode) {
      return severity === 'critical' ? 'rgba(244, 67, 54, 0.9)' :
             severity === 'warning' ? 'rgba(255, 152, 0, 0.9)' :
             'rgba(33, 150, 243, 0.9)';
    }
    return severity === 'critical' ? '#d32f2f' :
           severity === 'warning' ? '#ed6c02' :
           '#0288d1';
  };

  const getSeverityIcon = (severity) => {
    return severity === 'critical' ? <ErrorIcon /> :
           severity === 'warning' ? <WarningIcon /> :
           <InfoIcon />;
  };

  if (alerts.length === 0) {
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
            mb: 1.5,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontSize: '0.75rem'
          }}>
            Alerts
          </Typography>
          <Typography variant="body2" sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 300,
            color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
            fontSize: '0.85rem',
            mb: 2
          }}>
            No alerts at this time
          </Typography>
          <Typography variant="caption" sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 300,
            color: darkMode ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)',
            fontSize: '0.65rem',
            display: 'block',
            lineHeight: 1.4
          }}>
            Critical alerts require immediate attention. Warnings indicate potential issues. Info alerts provide general updates.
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
      boxShadow: 'none',
      overflow: 'visible'
    }}>
      <CardContent sx={{ p: 2.5, overflow: 'visible' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="subtitle2" sx={{
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 300,
              color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontSize: '0.75rem'
            }}>
              Alerts
            </Typography>
            <Chip
              label={alerts.length}
              size="small"
              sx={{
                bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)',
                fontSize: 10,
                height: 18,
                fontWeight: 300,
                border: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
                borderRadius: 0.5
              }}
            />
          </Box>
          <IconButton
            size="small"
            onClick={() => setExpanded(!expanded)}
            sx={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
              p: 0.5
            }}
          >
            {expanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
          </IconButton>
        </Box>

        <Collapse in={expanded} sx={{ '& .MuiCollapse-wrapperInner': { overflow: 'visible' } }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, overflow: 'visible' }}>
            {criticalAlerts.map((alert) => (
              <Box
                key={alert.id}
                sx={{
                  p: 1.5,
                  borderLeft: `2px solid ${getSeverityColor('critical')}`,
                  bgcolor: darkMode ? 'rgba(244, 67, 54, 0.03)' : 'rgba(244, 67, 54, 0.02)',
                  borderRadius: 0.5
                }}
              >
                <Typography variant="subtitle2" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 400,
                  color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                  mb: 0.5,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75
                }}>
                  <ErrorIcon sx={{ fontSize: 14, strokeWidth: 0.5, color: getSeverityColor('critical') }} />
                  {alert.title}
                </Typography>
                <Typography variant="body2" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                  fontSize: '0.8rem',
                  mb: 0.5,
                  overflow: 'visible',
                  whiteSpace: 'normal',
                  wordBreak: 'break-word'
                }}>
                  {alert.message}
                </Typography>
                <Typography variant="caption" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: getSeverityColor('critical'),
                  fontSize: '0.75rem',
                  display: 'block',
                  overflow: 'visible',
                  whiteSpace: 'normal',
                  wordBreak: 'break-word'
                }}>
                  {alert.action}
                </Typography>
              </Box>
            ))}

            {warningAlerts.map((alert) => (
              <Box
                key={alert.id}
                sx={{
                  p: 1.5,
                  borderLeft: `2px solid ${getSeverityColor('warning')}`,
                  bgcolor: darkMode ? 'rgba(255, 152, 0, 0.03)' : 'rgba(255, 152, 0, 0.02)',
                  borderRadius: 0.5
                }}
              >
                <Typography variant="subtitle2" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 400,
                  color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                  mb: 0.5,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75
                }}>
                  <WarningIcon sx={{ fontSize: 14, strokeWidth: 0.5, color: getSeverityColor('warning') }} />
                  {alert.title}
                </Typography>
                <Typography variant="body2" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                  fontSize: '0.8rem',
                  mb: 0.5,
                  overflow: 'visible',
                  whiteSpace: 'normal',
                  wordBreak: 'break-word'
                }}>
                  {alert.message}
                </Typography>
                <Typography variant="caption" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: getSeverityColor('warning'),
                  fontSize: '0.75rem',
                  display: 'block',
                  overflow: 'visible',
                  whiteSpace: 'normal',
                  wordBreak: 'break-word'
                }}>
                  {alert.action}
                </Typography>
              </Box>
            ))}

            {infoAlerts.map((alert) => (
              <Box
                key={alert.id}
                sx={{
                  p: 1.5,
                  borderLeft: `2px solid ${getSeverityColor('info')}`,
                  bgcolor: darkMode ? 'rgba(33, 150, 243, 0.03)' : 'rgba(33, 150, 243, 0.02)',
                  borderRadius: 0.5
                }}
              >
                <Typography variant="subtitle2" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 400,
                  color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                  mb: 0.5,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75
                }}>
                  <InfoIcon sx={{ fontSize: 14, strokeWidth: 0.5, color: getSeverityColor('info') }} />
                  {alert.title}
                </Typography>
                <Typography variant="body2" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                  fontSize: '0.8rem',
                  overflow: 'visible',
                  whiteSpace: 'normal',
                  wordBreak: 'break-word'
                }}>
                  {alert.message}
                </Typography>
              </Box>
            ))}
          </Box>
        </Collapse>
        <Typography variant="caption" sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          color: darkMode ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)',
          fontSize: '0.65rem',
          mt: 2,
          display: 'block',
          lineHeight: 1.4
        }}>
          Critical alerts require immediate attention. Warnings indicate potential issues. Info alerts provide general updates.
        </Typography>
      </CardContent>
    </Card>
  );
}
