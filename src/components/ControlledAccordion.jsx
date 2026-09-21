import * as React from 'react';
import { useState } from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import { ExpandLess, ExpandMore } from '@mui/icons-material';
import RowRadioButtonsGroup from './RowRadioButtonsGroup.jsx';
import DateSelector from './DateSelector.jsx';


export default function ControlledAccordions({ darkMode, setSelectedImageId, showLabelTraceToggles = false }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <Box sx={{
      bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
      backdropFilter: 'blur(10px)',
      border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.06)',
      borderRadius: 2,
      p: 2,
      maxWidth: '320px'
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: collapsed ? 0 : 1.5 }}>
        <Typography sx={{
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          fontSize: 13,
          color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          Day Selection
        </Typography>
        <IconButton
          size="small"
          onClick={() => setCollapsed(c => !c)}
          sx={{
            p: 0.25,
            color: darkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.35)',
            '&:hover': { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)' }
          }}
        >
          {collapsed ? <ExpandMore sx={{ fontSize: 16 }} /> : <ExpandLess sx={{ fontSize: 16 }} />}
        </IconButton>
      </Box>

      {!collapsed && (
        <>
          {/* KPI Labels above dropdown */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.25, mb: 0.5, pr: 5 }}>
            <Typography sx={{
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 300,
              fontSize: 9,
              color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
              textTransform: 'uppercase',
              letterSpacing: '0.3px',
              whiteSpace: 'nowrap'
            }}>
              Healthiness
            </Typography>
            <Typography sx={{
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 300,
              fontSize: 9,
              color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
              textTransform: 'uppercase',
              letterSpacing: '0.3px',
              whiteSpace: 'nowrap'
            }}>
              Risk Disease
            </Typography>
            <Typography sx={{
              fontFamily: 'Manrope, sans-serif',
              fontWeight: 300,
              fontSize: 9,
              color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
              textTransform: 'uppercase',
              letterSpacing: '0.3px',
              whiteSpace: 'nowrap'
            }}>
              Disease
            </Typography>
          </Box>

          <Box sx={{ mb: 2.5 }}>
            <DateSelector darkMode={darkMode} setSelectedImageId={setSelectedImageId} />
          </Box>

          <Box>
            <RowRadioButtonsGroup darkMode={darkMode} showLabelTraceToggles={showLabelTraceToggles} />
          </Box>
        </>
      )}
    </Box>
  );
}
