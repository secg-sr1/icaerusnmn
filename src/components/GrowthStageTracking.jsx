import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  LinearProgress,
  Stepper,
  Step,
  StepLabel,
  Chip
} from '@mui/material';
import {
  RadioButtonUncheckedOutlined as SeedlingIcon,
  CropFreeOutlined as VegetativeIcon,
  CircleOutlined as FloweringIcon,
  RadioButtonCheckedOutlined as FruitingIcon,
  CheckCircleOutlined as MatureIcon
} from '@mui/icons-material';
import { useStore } from '../store/useStore';
import { determineGrowthStage } from '../utils/insightsUtils';

const growthStages = [
  { label: 'Seedling', icon: <SeedlingIcon sx={{ fontSize: 18, strokeWidth: 0.5 }} />, color: '#9C27B0' },
  { label: 'Vegetative', icon: <VegetativeIcon sx={{ fontSize: 18, strokeWidth: 0.5 }} />, color: '#4CAF50' },
  { label: 'Flowering', icon: <FloweringIcon sx={{ fontSize: 18, strokeWidth: 0.5 }} />, color: '#FF9800' },
  { label: 'Fruiting', icon: <FruitingIcon sx={{ fontSize: 18, strokeWidth: 0.5 }} />, color: '#F44336' },
  { label: 'Maturation', icon: <MatureIcon sx={{ fontSize: 18, strokeWidth: 0.5 }} />, color: '#2196F3' }
];

export default function GrowthStageTracking({ darkMode = false }) {
  const [growthStage, setGrowthStage] = useState(null);
  const [daysSincePlanting, setDaysSincePlanting] = useState(null);
  const dateChange = useStore(state => state.dateChange);

  useEffect(() => {
    if (dateChange) {
      // Calculate days since planting (assuming planting date)
      const plantingDate = new Date('2023-04-01'); // Example planting date
      const currentDate = new Date(dateChange);
      const days = Math.floor((currentDate - plantingDate) / (1000 * 60 * 60 * 24));
      setDaysSincePlanting(days);

      // Get plant height using the same data structure as PlantHeightChart in report
      // This matches the data used in the report charts
      const heightData = [
        { date: '2023-04-21', height: 1.68 },
        { date: '2023-04-28', height: 1.17 },
        { date: '2023-05-05', height: 0.83 },
        { date: '2023-05-18', height: 1.98 },
        { date: '2023-05-26', height: 0.75 },
        { date: '2023-06-09', height: 1.03 },
        { date: '2023-07-28', height: 1.72 }
      ];
      
      const currentHeight = heightData.find(h => h.date === dateChange)?.height || 
                           heightData[heightData.length - 1]?.height || 0;
      
      const stage = determineGrowthStage(currentHeight, null, days);
      setGrowthStage(stage);
    }
  }, [dateChange]);

  const getCurrentStageIndex = () => {
    if (!growthStage) return 0;
    return growthStage.stageNumber - 1;
  };

  const calculateProgress = () => {
    if (!growthStage) return 0;
    return (growthStage.stageNumber / growthStages.length) * 100;
  };

  if (!growthStage) {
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

  const currentStageIndex = getCurrentStageIndex();
  const progress = calculateProgress();

  return (
    <Card sx={{
      bgcolor: 'transparent',
      border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
      borderRadius: 1,
      boxShadow: 'none'
    }}>
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
          <Typography variant="subtitle2" sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 300,
            color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontSize: '0.75rem'
          }}>
            Growth Stage
          </Typography>
          {daysSincePlanting !== null && (
            <Chip
              label={`Day ${daysSincePlanting}`}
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

        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              p: 1.5,
              borderRadius: 0.5,
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
              border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
              borderLeft: `2px solid ${growthStages[currentStageIndex].color}`
            }}>
              <Box sx={{ color: growthStages[currentStageIndex].color }}>
                {growthStages[currentStageIndex].icon}
              </Box>
              <Box>
                <Typography variant="h6" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 400,
                  color: darkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)',
                  fontSize: '1rem'
                }}>
                  {growthStage.stage}
                </Typography>
                <Typography variant="caption" sx={{
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 300,
                  color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                  fontSize: '0.7rem'
                }}>
                  Stage {growthStage.stageNumber} of {growthStages.length}
                </Typography>
              </Box>
            </Box>
          </Box>

          <LinearProgress
            variant="determinate"
            value={progress}
            sx={{
              height: 2,
              borderRadius: 0,
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
              '& .MuiLinearProgress-bar': {
                bgcolor: growthStages[currentStageIndex].color
              }
            }}
          />
        </Box>

        <Stepper activeStep={currentStageIndex} alternativeLabel>
          {growthStages.map((stage, index) => (
            <Step key={stage.label}>
              <StepLabel
                StepIconComponent={() => (
                  <Box sx={{
                    color: index <= currentStageIndex ? stage.color : 
                          (darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'),
                    '& svg': {
                      fontSize: 16,
                      strokeWidth: 0.5
                    }
                  }}>
                    {stage.icon}
                  </Box>
                )}
                sx={{
                  '& .MuiStepLabel-label': {
                    fontFamily: 'Manrope, sans-serif',
                    fontSize: 10,
                    fontWeight: 300,
                    color: index <= currentStageIndex ? 
                          (darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)') :
                          (darkMode ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)')
                  }
                }}
              >
                {stage.label}
              </StepLabel>
            </Step>
          ))}
        </Stepper>
        <Typography variant="caption" sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          color: darkMode ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)',
          fontSize: '0.65rem',
          mt: 2,
          display: 'block',
          lineHeight: 1.4
        }}>
          Current growth stage determined by plant height and days since planting.
        </Typography>
      </CardContent>
    </Card>
  );
}
