import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Button
} from '@mui/material';
import {
  WaterDropOutlined as IrrigationIcon,
  LocalHospitalOutlined as HealthIcon,
  TrendingUpOutlined as GrowthIcon,
  BugReportOutlined as DiseaseIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { generateRecommendations, calculateGrowthRate } from '../utils/insightsUtils';
import { getKPIData } from '../utils/kpiUtils';
import api from '../services/api';

export default function RecommendationsPanel({ darkMode = false }) {
  const [recommendations, setRecommendations] = useState([]);
  const [sensorData, setSensorData] = useState(null);
  const [plantHeights, setPlantHeights] = useState([]);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch sensor data
        const sensorResponse = await api.get('/assets/6fea8482-2720-45c8-b605-d3a9440116fe.json');
        if (sensorResponse.data && sensorResponse.data.length > 0) {
          const latest = sensorResponse.data[sensorResponse.data.length - 1];
          setSensorData(latest.values || latest);
        }

        // Fetch plant height data (using dummy data structure for now)
        // In real implementation, this would come from API
        const heightData = [
          { date: '2023-04-21', height: 1.68 },
          { date: '2023-04-28', height: 1.17 },
          { date: '2023-05-05', height: 0.83 },
          { date: '2023-05-18', height: 1.98 },
          { date: '2023-05-26', height: 0.75 },
          { date: '2023-06-09', height: 1.03 },
          { date: '2023-07-28', height: 1.72 }
        ];
        setPlantHeights(heightData);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    if (dateChange) {
      fetchData();
    }
  }, [dateChange]);

  useEffect(() => {
    if (dateChange) {
      const kpiData = getKPIData(dateChange);
      const heights = plantHeights.map(h => h.height);
      const dates = plantHeights.map(h => h.date);
      const growthRate = calculateGrowthRate(heights, dates);
      const recs = generateRecommendations(kpiData, sensorData, growthRate, dateChange);
      setRecommendations(recs);
    }
  }, [dateChange, sensorData, plantHeights]);

  const getCategoryIcon = (category) => {
    const iconStyle = {
      fontSize: '0.9rem',
      strokeWidth: 0.5
    };
    switch (category) {
      case 'Irrigation':
        return <IrrigationIcon sx={iconStyle} />;
      case 'Health':
        return <HealthIcon sx={iconStyle} />;
      case 'Disease Management':
        return <DiseaseIcon sx={iconStyle} />;
      case 'Growth':
        return <GrowthIcon sx={iconStyle} />;
      default:
        return null;
    }
  };

  const getPriorityColor = (priority) => {
    if (darkMode) {
      return priority === 'high' ? 'rgba(244, 67, 54, 0.9)' :
             priority === 'medium' ? 'rgba(255, 152, 0, 0.9)' :
             'rgba(76, 175, 80, 0.9)';
    }
    return priority === 'high' ? '#d32f2f' :
           priority === 'medium' ? '#ed6c02' :
           '#2e7d32';
  };

  const highPriorityRecs = useMemo(() => recommendations.filter(r => r.priority === 'high'), [recommendations]);
  const mediumPriorityRecs = useMemo(() => recommendations.filter(r => r.priority === 'medium'), [recommendations]);
  const lowPriorityRecs = useMemo(() => recommendations.filter(r => r.priority === 'low'), [recommendations]);

  return (
    <Card sx={{
      bgcolor: 'transparent',
      border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
      borderRadius: 1,
      boxShadow: 'none'
    }}>
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2.5 }}>
          <Typography variant="subtitle2" sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 300,
            color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontSize: '0.75rem'
          }}>
            Recommendations
          </Typography>
          {recommendations.length > 0 && (
            <Chip
              label={recommendations.length}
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
          )}
        </Box>

        {recommendations.length === 0 ? (
            <Typography variant="body2" sx={{
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 300,
              color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
              fontSize: '0.85rem'
            }}>
              No recommendations
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* High Priority */}
              {highPriorityRecs.length > 0 && (
                <Box>
                  <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                    mb: 1,
                    textTransform: 'uppercase',
                    fontSize: '0.7rem',
                    letterSpacing: '0.5px'
                  }}>
                    High Priority
                  </Typography>
                  {highPriorityRecs.map((rec, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        p: 1.5,
                        mb: 1.5,
                        borderRadius: 0.5,
                        bgcolor: darkMode ? 'rgba(244, 67, 54, 0.03)' : 'rgba(244, 67, 54, 0.02)',
                        borderLeft: `2px solid ${getPriorityColor('high')}`
                      }}
                    >
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" sx={{
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 400,
                          color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                          mb: 0.75,
                          fontSize: '0.85rem'
                        }}>
                          {rec.title}
                        </Typography>
                        <Typography variant="body2" sx={{
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 300,
                          color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                          mb: 1,
                          fontSize: '0.8rem'
                        }}>
                          {rec.description}
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                          {rec.actions.map((action, actionIdx) => (
                            <Typography key={actionIdx} variant="caption" sx={{
                              fontFamily: 'Manrope, sans-serif',
                              fontWeight: 300,
                              color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                              fontSize: '0.75rem',
                              pl: 1,
                              position: 'relative',
                              '&:before': {
                                content: '"•"',
                                position: 'absolute',
                                left: 0,
                                color: getPriorityColor('high')
                              }
                            }}>
                              {action}
                            </Typography>
                          ))}
                        </Box>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}

              {/* Medium Priority */}
              {mediumPriorityRecs.length > 0 && (
                <Box>
                  {highPriorityRecs.length > 0 && (
                    <Box sx={{
                      height: 1,
                      bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                      my: 2
                    }} />
                  )}
                  <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                    mb: 1,
                    textTransform: 'uppercase',
                    fontSize: '0.7rem',
                    letterSpacing: '0.5px'
                  }}>
                    Medium Priority
                  </Typography>
                  {mediumPriorityRecs.map((rec, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        p: 1.5,
                        mb: 1.5,
                        borderRadius: 0.5,
                        bgcolor: darkMode ? 'rgba(255, 152, 0, 0.03)' : 'rgba(255, 152, 0, 0.02)',
                        borderLeft: `2px solid ${getPriorityColor('medium')}`
                      }}
                    >
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" sx={{
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 400,
                          color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                          mb: 0.5,
                          fontSize: '0.85rem'
                        }}>
                          {rec.title}
                        </Typography>
                        <Typography variant="body2" sx={{
                          fontFamily: 'Manrope, sans-serif',
                          fontWeight: 300,
                          color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                          fontSize: '0.8rem'
                        }}>
                          {rec.description}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}

              {/* Low Priority */}
              {lowPriorityRecs.length > 0 && (
                <Box>
                  {(highPriorityRecs.length > 0 || mediumPriorityRecs.length > 0) && (
                    <Box sx={{
                      height: 1,
                      bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                      my: 2
                    }} />
                  )}
                  <Typography variant="caption" sx={{
                    fontFamily: 'Manrope, sans-serif',
                    fontWeight: 300,
                    color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                    mb: 1,
                    textTransform: 'uppercase',
                    fontSize: '0.7rem',
                    letterSpacing: '0.5px'
                  }}>
                    Low Priority
                  </Typography>
                  {lowPriorityRecs.map((rec, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        p: 1.5,
                        mb: 1,
                        borderRadius: 0.5,
                        bgcolor: darkMode ? 'rgba(76, 175, 80, 0.03)' : 'rgba(76, 175, 80, 0.02)',
                        borderLeft: `2px solid ${getPriorityColor('low')}`
                      }}
                    >
                      <Typography variant="body2" sx={{
                        fontFamily: 'Manrope, sans-serif',
                        fontWeight: 400,
                        color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)',
                        mb: 0.25,
                        fontSize: '0.8rem'
                      }}>
                        {rec.title}
                      </Typography>
                      <Typography variant="caption" sx={{
                        fontFamily: 'Manrope, sans-serif',
                        fontWeight: 300,
                        color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                        fontSize: '0.75rem'
                      }}>
                        {rec.description}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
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
          Actionable recommendations based on current field conditions and sensor data.
        </Typography>
      </CardContent>
    </Card>
  );
}
