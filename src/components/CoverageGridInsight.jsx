import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography
} from '@mui/material';
import GridOnOutlinedIcon from '@mui/icons-material/GridOnOutlined';

export default function CoverageGridInsight({ darkMode = false }) {
  return (
    <Card sx={{
      bgcolor: 'transparent',
      border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)',
      borderRadius: 1,
      boxShadow: 'none'
    }}>
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <GridOnOutlinedIcon sx={{
            fontSize: 16,
            color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
            strokeWidth: 0.5
          }} />
          <Typography variant="subtitle2" sx={{
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 300,
            color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontSize: '0.75rem'
          }}>
            Coverage Grid
          </Typography>
        </Box>
        <Box
          component="img"
          src="/ICAERUS_GRID.png"
          alt="ICAERUS field coverage grid"
          loading="eager"
          sx={{
            width: '100%',
            minHeight: 240,
            maxHeight: 420,
            objectFit: 'contain',
            borderRadius: 0.5,
            bgcolor: darkMode ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.04)',
            p: 1,
            border: darkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(0, 0, 0, 0.05)'
          }}
        />
        <Typography variant="caption" sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          color: darkMode ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)',
          fontSize: '0.65rem',
          mt: 1.5,
          display: 'block',
          lineHeight: 1.4
        }}>
          Field coverage grid from orthomosaic data. Each cell represents a sampled area for monitoring.
        </Typography>
      </CardContent>
    </Card>
  );
}
