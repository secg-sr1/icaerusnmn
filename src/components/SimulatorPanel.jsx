import React from 'react';
import { Box, Button, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { CameraAlt, Pause, PlayArrow, Replay } from '@mui/icons-material';
import { useStore } from '../store/useStore';
import DroneCameraFeed from './DroneCameraFeed';

const sensors = ['RGB', 'Green', 'Red', 'Red Edge', 'NIR'];

export default function SimulatorPanel({ pointCloud, darkMode }) {
  const status = useStore((state) => state.simulatorStatus);
  const setStatus = useStore((state) => state.setSimulatorStatus);
  const speed = useStore((state) => state.simulatorSpeed);
  const setSpeed = useStore((state) => state.setSimulatorSpeed);
  const sensor = useStore((state) => state.simulatorSensor);
  const setSensor = useStore((state) => state.setSimulatorSensor);
  const reset = useStore((state) => state.resetSimulator);
  const telemetry = useStore((state) => state.simulatorTelemetry);
  const liveCapture = useStore((state) => state.simulatorCapture);
  const photoNumber = Math.max(0, Math.floor(telemetry.photos));
  const displayedPhoto = liveCapture?.photo ?? photoNumber;
  const sampleName = `M3M_${(liveCapture?.sensor ?? sensor).replace(/\s/g, '').toUpperCase()}_${String(displayedPhoto).padStart(4, '0')}.JPG`;
  const previewSensor = liveCapture?.sensor ?? sensor;

  const active = status === 'running' || status === 'returning';
  const statusLabel = status === 'idle' ? 'Ready' : status === 'completed' ? 'Mission complete' : status === 'returning' ? 'Returning home' : status === 'paused' ? 'Paused' : 'In flight';
  const metric = (label, value) => (
    <Box><Typography sx={{ color: 'text.secondary', fontSize: 10 }}>{label}</Typography><Typography sx={{ fontSize: 12, fontWeight: 500 }}>{value}</Typography></Box>
  );

  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1.5 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 500 }}>DJI Mavic 3M Simulator</Typography>
        <Typography sx={{ fontSize: 10, color: active ? 'primary.main' : 'text.secondary' }}>{statusLabel}</Typography>
      </Box>

      <Box sx={{ mb: 1.5, px: 1, py: 0.8, bgcolor: 'action.hover', borderLeft: 3, borderColor: active ? 'primary.main' : 'text.disabled' }}>
        <Typography sx={{ fontSize: 10.5, fontWeight: 600 }}>
          {status === 'idle' ? 'Home ready · lower parcel tip' : status === 'completed' ? 'Landed at Home' : status === 'returning' ? 'Returning to Home' : active ? (telemetry.photos > 0 ? `Capturing vines · ${sensor}` : `Flying to capture leg · ${sensor} armed`) : 'Mission paused'}
        </Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 9.5 }}>
          Photo markers remain visible along each capture leg.
        </Typography>
      </Box>

      <Box sx={{ mb: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.6 }}>
          <Typography sx={{ fontSize: 10, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}><CameraAlt sx={{ fontSize: 13 }} /> Drone camera</Typography>
          <Typography sx={{ fontSize: 9, color: liveCapture ? 'primary.main' : active ? 'success.main' : 'text.secondary' }}>{liveCapture ? 'CAPTURING' : active ? 'LIVE' : 'STANDBY'}</Typography>
        </Box>
        <Box sx={{ position: 'relative', width: '100%', aspectRatio: '4 / 3', overflow: 'hidden', bgcolor: '#171a18', boxShadow: 'inset 0 0 0 1px rgba(128,128,128,.35)' }}>
          {(active || liveCapture) && <DroneCameraFeed pointCloud={pointCloud} darkMode={darkMode} />}
          <Box key={`flash-${liveCapture?.id ?? 'idle'}`} sx={{ position: 'absolute', inset: 0, bgcolor: '#fff', opacity: 0, animation: liveCapture ? 'simulatorFlash .18s ease-out' : 'none', '@keyframes simulatorFlash': { '0%': { opacity: 0.95 }, '100%': { opacity: 0 } } }} />
          <Box sx={{ position: 'absolute', inset: 10, border: '1px solid rgba(255,255,255,.72)', '&::before': { content: '""', position: 'absolute', left: '50%', top: 0, bottom: 0, borderLeft: '1px solid rgba(255,255,255,.2)' }, '&::after': { content: '""', position: 'absolute', top: '50%', left: 0, right: 0, borderTop: '1px solid rgba(255,255,255,.2)' } }} />
          {!active && !liveCapture && <Typography sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'rgba(255,255,255,.58)', fontSize: 9, letterSpacing: 1 }}>CAMERA OFF</Typography>}
          <Typography sx={{ position: 'absolute', left: 7, bottom: 5, px: 0.5, bgcolor: 'rgba(0,0,0,.68)', color: '#fff', fontSize: 8.5 }}>{previewSensor} · 4:3 · 1 m interval</Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mt: 0.55 }}>
          <Typography noWrap sx={{ color: liveCapture ? 'primary.main' : 'text.secondary', fontSize: 8.5 }}>{liveCapture ? `Saving ${sampleName}` : photoNumber ? `Last saved · ${sampleName}` : 'Waiting for first capture…'}</Typography>
          <Typography noWrap sx={{ color: 'text.secondary', fontSize: 8.5 }}>{photoNumber ? `${photoNumber} saved` : 'Mission samples'}</Typography>
        </Box>
      </Box>

      <Typography sx={{ color: 'text.secondary', fontSize: 10, mb: 0.6 }}>Capture sensor</Typography>
      <ToggleButtonGroup exclusive value={sensor} onChange={(_, value) => value && setSensor(value)} size="small" sx={{ width: '100%', mb: 1.5, '& .MuiToggleButton-root': { flex: 1, border: 0, px: 0.4, py: 0.5, fontSize: 9, textTransform: 'none' } }}>
        {sensors.map((item) => <ToggleButton key={item} value={item}>{item}</ToggleButton>)}
      </ToggleButtonGroup>

      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.75, mb: 1 }}>
        <Button variant="contained" startIcon={active ? <Pause /> : <PlayArrow />} disabled={status === 'completed'} onClick={() => setStatus(active ? 'paused' : 'running')} sx={{ fontSize: 11 }}>
          {active ? 'Pause' : status === 'paused' ? 'Resume' : 'Start'}
        </Button>
        <Button variant="outlined" startIcon={<Replay />} onClick={reset} sx={{ fontSize: 11 }}>Reset</Button>
      </Box>

      <ToggleButtonGroup exclusive value={speed} onChange={(_, value) => value && setSpeed(value)} size="small" sx={{ width: '100%', mb: 1.5, '& .MuiToggleButton-root': { flex: 1, border: 0, py: 0.45, fontSize: 10 } }}>
        {[0.5, 1, 4].map((value) => <ToggleButton key={value} value={value}>{value}×</ToggleButton>)}
      </ToggleButtonGroup>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 1.25, py: 1.25, borderTop: 1, borderColor: 'divider' }}>
        {metric('Waypoint', `${telemetry.waypoint}/7`)}
        {metric('Altitude', `${telemetry.altitude.toFixed(1)} m`)}
        {metric('Speed', `${active ? telemetry.speed.toFixed(1) : '0.0'} m/s`)}
        {metric('Battery', `${telemetry.battery.toFixed(1)}%`)}
        {metric('Distance', `${telemetry.distance.toFixed(1)} m`)}
        {metric('Photos', telemetry.photos)}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 1.1, borderTop: 1, borderColor: 'divider' }}>
        <Typography sx={{ color: 'text.secondary', fontSize: 10 }}>Positioning · {telemetry.positioning}</Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 10 }}>43 min · 15 m/s max</Typography>
      </Box>
    </Box>
  );
}
