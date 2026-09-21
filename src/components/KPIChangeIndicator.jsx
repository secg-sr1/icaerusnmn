import React, { useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { TrendingUp, TrendingDown, Remove } from '@mui/icons-material';
import { getKPIData } from '../utils/kpiUtils';
import { parseISO, isValid, subDays } from 'date-fns';

function Sparkline({ values, positiveColor, negativeColor, darkMode }) {
    if (!values || values.length < 2) return null;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const W = 80;
    const H = 20;
    const pts = values.map((v, i) => {
        const x = (i / (values.length - 1)) * W;
        const y = H - ((v - min) / range) * (H - 2) - 1;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    const last = values[values.length - 1];
    const first = values[0];
    const trending = last >= first;
    const color = trending ? positiveColor : negativeColor;
    const lastX = W;
    const lastY = H - ((last - min) / range) * (H - 2) - 1;
    return (
        <svg width={W} height={H} style={{ overflow: 'visible', display: 'block' }}>
            <polyline
                points={pts}
                fill="none"
                stroke={color}
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.6}
            />
            <circle cx={lastX} cy={lastY} r={2.5} fill={color} opacity={0.8} />
        </svg>
    );
}

export default function KPIChangeIndicator({ selectedDate, darkMode = false }) {

  // Generate dummy data based on date (deterministic but varies by date)
  const kpiData = useMemo(() => {
    if (!selectedDate) return null;
    return getKPIData(selectedDate);
  }, [selectedDate]);

  // Generate sparkline series: 8 data points, 14 days apart, ending at selectedDate
  const sparkSeries = useMemo(() => {
    if (!selectedDate) return null;
    const base = parseISO(selectedDate);
    if (!isValid(base)) return null;
    const points = Array.from({ length: 8 }, (_, i) => {
      const d = subDays(base, (7 - i) * 14);
      return getKPIData(d.toISOString().slice(0, 10));
    }).filter(Boolean);
    return {
      healthiness: points.map(p => p.healthiness.value),
      riskDisease: points.map(p => p.riskDisease.value),
      diseases: points.map(p => p.diseases.value),
    };
  }, [selectedDate]);

  if (!kpiData) return null;

  const KPIItem = ({ label, value, change, changePercent, isPositive = true, darkMode, sparkValues }) => {
    const isPositiveChange = change > 0;
    const hasChange = change !== 0;
    
    return (
      <Box sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
        py: 1.5,
        px: 2,
        borderRadius: 1.5,
        bgcolor: darkMode ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.01)',
        border: darkMode ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid rgba(0, 0, 0, 0.04)',
        transition: 'all 0.2s ease',
        '&:hover': {
          bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)'
        }
      }}>
        <Typography sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          fontSize: 11,
          color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          mb: 0.5
        }}>
          {label}
        </Typography>
        
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Typography sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 400,
            fontSize: 24,
            lineHeight: 1,
            color: darkMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.9)'
          }}>
            {value}
          </Typography>
          
          {hasChange && (
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.25,
              px: 1,
              py: 0.25,
              borderRadius: 1,
              bgcolor: isPositiveChange 
                ? (darkMode ? 'rgba(76, 175, 80, 0.15)' : 'rgba(76, 175, 80, 0.1)')
                : (darkMode ? 'rgba(244, 67, 54, 0.15)' : 'rgba(244, 67, 54, 0.1)')
            }}>
              {isPositiveChange ? (
                <TrendingUp sx={{
                  fontSize: 14,
                  color: darkMode ? 'rgba(76, 175, 80, 0.9)' : 'rgba(76, 175, 80, 0.8)'
                }} />
              ) : (
                <TrendingDown sx={{
                  fontSize: 14,
                  color: darkMode ? 'rgba(244, 67, 54, 0.9)' : 'rgba(244, 67, 54, 0.8)'
                }} />
              )}
              <Typography sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 400,
                fontSize: 11,
                color: isPositiveChange
                  ? (darkMode ? 'rgba(76, 175, 80, 0.9)' : 'rgba(76, 175, 80, 0.8)')
                  : (darkMode ? 'rgba(244, 67, 54, 0.9)' : 'rgba(244, 67, 54, 0.8)'),
                lineHeight: 1
              }}>
                {Math.abs(change)} ({Math.abs(changePercent)}%)
              </Typography>
            </Box>
          )}
          
          {!hasChange && (
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.25,
              px: 1,
              py: 0.25,
              borderRadius: 1,
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)'
            }}>
              <Remove sx={{
                fontSize: 14,
                color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)'
              }} />
              <Typography sx={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 300,
                fontSize: 11,
                color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
                lineHeight: 1
              }}>
                No change
              </Typography>
            </Box>
          )}
        </Box>

        {sparkValues && sparkValues.length > 1 && (
          <Box sx={{ mt: 1 }}>
            <Sparkline
              values={sparkValues}
              positiveColor={darkMode ? 'rgba(76, 175, 80, 0.8)' : 'rgba(76, 175, 80, 0.7)'}
              negativeColor={darkMode ? 'rgba(244, 67, 54, 0.8)' : 'rgba(244, 67, 54, 0.7)'}
              darkMode={darkMode}
            />
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
      minWidth: '240px'
    }}>
      <KPIItem
        label="Healthiness"
        value={kpiData.healthiness.value}
        change={kpiData.healthiness.change}
        changePercent={kpiData.healthiness.changePercent}
        isPositive={kpiData.healthiness.change > 0}
        darkMode={darkMode}
        sparkValues={sparkSeries?.healthiness}
      />

      <KPIItem
        label="Risk Disease"
        value={kpiData.riskDisease.value}
        change={kpiData.riskDisease.change}
        changePercent={kpiData.riskDisease.changePercent}
        isPositive={kpiData.riskDisease.change < 0}
        darkMode={darkMode}
        sparkValues={sparkSeries?.riskDisease}
      />

      <KPIItem
        label="Diseases"
        value={kpiData.diseases.value}
        change={kpiData.diseases.change}
        changePercent={kpiData.diseases.changePercent}
        isPositive={kpiData.diseases.change < 0}
        darkMode={darkMode}
        sparkValues={sparkSeries?.diseases}
      />
    </Box>
  );
}
