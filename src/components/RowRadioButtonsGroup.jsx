import * as React from 'react';
import { useRef } from 'react';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import { Switch } from '@mui/material';
import { useStore } from '../store/useStore.jsx';



import { useNavigate, useLocation } from 'react-router-dom';


export default function RowRadioButtonsGroup({ darkMode = false, showLabelTraceToggles = false }) {

  const navigate = useNavigate();
  const location = useLocation();
  const dateChange = useStore(state => state.dateChange);
  const setValue = useStore(state => state.setValue);

  const showTrace = useStore(state => state.showTrace);
  const setShowTrace = useStore(state => state.setShowTrace);

  const showLabels = useStore(state => state.showLabels);
  const setShowLabels = useStore(state => state.setShowLabels);

  const showPlantLocator = useStore(state => state.showPlantLocator);
  const setShowPlantLocator = useStore(state => state.setShowPlantLocator);

  const showPlantDiseases = useStore(state => state.showPlantDiseases);
  const setShowPlantDiseases = useStore(state => state.setShowPlantDiseases);

  const showPlantRisk = useStore(state => state.showPlantRisk);
  const setShowPlantRisk = useStore(state => state.setShowPlantRisk);

  // Track explicitly user-initiated changes
  const userInitiated = useRef(false);

  const handleRadioChange = (event) => {
    const type = event.target.value;

    userInitiated.current = true; 
    setValue(type);

    if (location.pathname.startsWith('/orthomosaic')) {
      navigate(`/orthomosaic/${dateChange}-${type}`, { replace: true });
    } else if (location.pathname.startsWith('/model')) {
      navigate(`/model/${dateChange}-${type}`, { replace: true });
    }
  };

  const handleLabelsToggle = (event) => {
    setShowLabels(event.target.checked);
  };

  const handleTraceToggle = (event) => {
    setShowTrace(event.target.checked);
  };

  const handlePlantLocatorToggle = (event) => {
    const enabled = event.target.checked;
    setShowPlantLocator(enabled);
    if (enabled) {
      setShowPlantDiseases(false);
      setShowPlantRisk(false);
    }
  };

  const handlePlantDiseasesToggle = (event) => {
    const enabled = event.target.checked;
    setShowPlantDiseases(enabled);
    if (enabled) {
      setShowPlantLocator(false);
      setShowPlantRisk(false);
    }
  };

  const handlePlantRiskToggle = (event) => {
    const enabled = event.target.checked;
    setShowPlantRisk(enabled);
    if (enabled) {
      setShowPlantLocator(false);
      setShowPlantDiseases(false);
    }
  };


  return (
    <FormControl sx={{ fontFamily: 'Manrope, sans-serif' }}> 
      <RadioGroup
        row
        aria-labelledby="demo-row-radio-buttons-group-label"
        name="row-radio-buttons-group"
        sx={{ display:'flex', flexWrap: 'wrap', gap: 1 }}
        defaultValue="RGB"
        onChange={handleRadioChange}
      >
        <FormControlLabel 
          sx={{
            '& .MuiFormControlLabel-label': {
              fontFamily: 'Manrope, sans-serif', 
              fontWeight: 300,
              fontSize: 13,
              ml: 0.5
            },
          }}
          value="RGB" 
          control={
            <Radio 
              size="small"
              sx={{
                color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                '&.Mui-checked': {
                  color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)'
                }
              }}
            />
          } 
          label="RGB" 
        />
        <FormControlLabel 
          sx={{
            '& .MuiFormControlLabel-label': {
              fontFamily: 'Manrope, sans-serif', 
              fontWeight: 300,
              fontSize: 13,
              ml: 0.5
            },
          }}
          value="NDVI" 
          control={
            <Radio 
              size="small"
              sx={{
                color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                '&.Mui-checked': {
                  color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)'
                }
              }}
            />
          } 
          label="NDVI" 
        />
        <FormControlLabel 
          sx={{
            '& .MuiFormControlLabel-label': {
              fontFamily: 'Manrope, sans-serif', 
              fontWeight: 300,
              fontSize: 13,
              ml: 0.5
            },
          }}
          value="NIR" 
          control={
            <Radio 
              size="small"
              sx={{
                color: darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                '&.Mui-checked': {
                  color: darkMode ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)'
                }
              }}
            />
          } 
          label="NIR" 
        />

        {showLabelTraceToggles && (
          <>
            <FormControlLabel 
              value="Labels" 
              control={
                <Switch 
                  size="small"
                  checked={showLabels} 
                  onChange={handleLabelsToggle}
                  sx={{
                    '& .MuiSwitch-switchBase.Mui-checked': {
                      color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)'
                    }
                  }}
                />
              } 
              sx={{
                '& .MuiFormControlLabel-label': {
                  fontFamily: 'Manrope, sans-serif', 
                  fontWeight: 300,
                  fontSize: 13,
                  ml: 0.5
                },
              }}
              label="Labels"
            />

            <FormControlLabel 
              value="Trace" 
              control={
                <Switch 
                  size="small"
                  checked={showTrace} 
                  onChange={handleTraceToggle}
                  sx={{
                    '& .MuiSwitch-switchBase.Mui-checked': {
                      color: darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)'
                    }
                  }}
                />
              } 
              sx={{
                '& .MuiFormControlLabel-label': {
                  fontFamily: 'Manrope, sans-serif', 
                  fontWeight: 300,
                  fontSize: 13,
                  ml: 0.5
                },
              }}
              label="Trace"
            />

            <FormControlLabel
              value="Plant locator"
              control={
                <Switch
                  size="small"
                  checked={showPlantLocator}
                  onChange={handlePlantLocatorToggle}
                  sx={{
                    '& .MuiSwitch-switchBase.Mui-checked': {
                      color: darkMode ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.8)'
                    }
                  }}
                />
              }
              sx={{
                '& .MuiFormControlLabel-label': {
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 500,
                  fontSize: 13,
                  ml: 0.5
                },
              }}
              label="Plant locator"
            />

            <FormControlLabel
              value="Plant diseases"
              control={
                <Switch
                  size="small"
                  checked={showPlantDiseases}
                  onChange={handlePlantDiseasesToggle}
                  sx={{
                    '& .MuiSwitch-switchBase.Mui-checked': {
                      color: darkMode ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.8)'
                    }
                  }}
                />
              }
              sx={{
                '& .MuiFormControlLabel-label': {
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 500,
                  fontSize: 13,
                  ml: 0.5
                },
              }}
              label="Plant diseases"
            />

            <FormControlLabel
              value="Risk"
              control={
                <Switch
                  size="small"
                  checked={showPlantRisk}
                  onChange={handlePlantRiskToggle}
                  sx={{
                    '& .MuiSwitch-switchBase.Mui-checked': {
                      color: darkMode ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.8)'
                    }
                  }}
                />
              }
              sx={{
                '& .MuiFormControlLabel-label': {
                  fontFamily: 'Manrope, sans-serif',
                  fontWeight: 500,
                  fontSize: 13,
                  ml: 0.5
                },
              }}
              label="Risk"
            />

          </>
        )}
      </RadioGroup>
    </FormControl>
  );
}
