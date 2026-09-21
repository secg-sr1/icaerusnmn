import React, { useState, useEffect } from 'react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../store/useStore.jsx';

export default function ColorToggleButton({ darkMode = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const setTabChange = useStore(state => state.setTabChange);

  const getAlignmentFromPath = (path) => {
    if (path.includes('/report-charts')) return 'charts';
    if (path.includes('/report-leaves')) return 'leaves';
    if (path.includes('/report-health')) return 'health';
    return 'charts'; // default value
  };

  const [alignment, setAlignment] = useState(getAlignmentFromPath(location.pathname));

  useEffect(() => {
    setAlignment(getAlignmentFromPath(location.pathname));
  }, [location.pathname]);

  const handleChange = (event, newAlignment) => {
    if (newAlignment !== null) {
      setAlignment(newAlignment);
      setTabChange(newAlignment);

      if (newAlignment === 'charts') navigate('/report-charts');
      else if (newAlignment === 'leaves') navigate('/report-leaves');
      else if (newAlignment === 'health') navigate('/report-health');
    }
  };

  return (
    <ToggleButtonGroup
      value={alignment}
      exclusive
      onChange={handleChange}
      aria-label="Platform"
      sx={{
        bgcolor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
        borderRadius: 2,
        border: darkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.06)',
        '& .MuiToggleButton-root': {
          fontFamily: 'Manrope, sans-serif',
          fontWeight: 300,
          fontSize: 13,
          textTransform: 'lowercase',
          color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)',
          border: 'none',
          px: 2.5,
          py: 0.75,
          '&.Mui-selected': {
            bgcolor: darkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
            color: darkMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.9)',
            '&:hover': {
              bgcolor: darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.12)'
            }
          },
          '&:hover': {
            bgcolor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)'
          }
        }
      }}
    >
      <ToggleButton value="charts">charts</ToggleButton>
      <ToggleButton value="leaves">leaves</ToggleButton>
      <ToggleButton value="health">health</ToggleButton>
    </ToggleButtonGroup>
  );
}
