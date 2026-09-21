import React from 'react';
import { Box, Button, LinearProgress, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { CameraAlt, Pause, PlayArrow, Replay } from '@mui/icons-material';
import { useStore } from '../store/useStore';
import DroneCameraFeed from './DroneCameraFeed';

export default function TracePanel({ pointCloud, darkMode }) {
  const status = useStore((state) => state.traceStatus);
  const setStatus = useStore((state) => state.setTraceStatus);
  const speed = useStore((state) => state.traceSpeed);
  const setSpeed = useStore((state) => state.setTraceSpeed);
  const progress = useStore((state) => state.traceProgress);
  const reset = useStore((state) => state.resetTrace);
  const source = useStore((state) => state.traceSource);
  const setSource = useStore((state) => state.setTraceSource);
  const running = status === 'running';
  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 500 }}>Point-cloud reconstruction</Typography>
        <Typography sx={{ fontSize: 9, color: running ? 'primary.main' : 'text.secondary' }}>{status === 'completed' ? 'COMPLETE' : running ? 'SCANNING' : 'PAUSED'}</Typography>
      </Box>
      <Typography sx={{ color: 'text.secondary', fontSize: 10, mb: 0.7 }}>{source === 'rows' ? 'Generated row guides · progressive true-color recovery' : 'Recorded JSON waypoints · indexed navigation'}</Typography>
      <ToggleButtonGroup exclusive value={source} onChange={(_, value) => { if (value) { setSource(value); reset(); } }} size="small" sx={{ width: '100%', mb: 1.2, '& .MuiToggleButton-root': { flex: 1, border: 0, py: 0.5, fontSize: 10, textTransform: 'none' } }}>
        <ToggleButton value="rows">Row guides</ToggleButton>
        <ToggleButton value="json">Recorded JSON</ToggleButton>
      </ToggleButtonGroup>
      <Box sx={{ mb: 1.25 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.55 }}>
          <Typography sx={{ fontSize: 10, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}><CameraAlt sx={{ fontSize: 13 }} /> Drone camera</Typography>
          <Typography sx={{ fontSize: 9, color: running ? 'success.main' : 'text.secondary' }}>{running ? 'LIVE' : 'STANDBY'}</Typography>
        </Box>
        <Box sx={{ position: 'relative', width: '100%', aspectRatio: '4 / 3', overflow: 'hidden', bgcolor: '#171a18', boxShadow: 'inset 0 0 0 1px rgba(128,128,128,.35)' }}>
          {(running || progress > 0) && <DroneCameraFeed pointCloud={pointCloud} darkMode={darkMode} telemetrySource="trace" />}
          <Box sx={{ position: 'absolute', inset: 10, border: '1px solid rgba(255,255,255,.7)', '&::before': { content: '""', position: 'absolute', left: '50%', top: 0, bottom: 0, borderLeft: '1px solid rgba(255,255,255,.18)' }, '&::after': { content: '""', position: 'absolute', top: '50%', left: 0, right: 0, borderTop: '1px solid rgba(255,255,255,.18)' } }} />
          {!running && progress === 0 && <Typography sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'rgba(255,255,255,.58)', fontSize: 9, letterSpacing: 1 }}>CAMERA OFF</Typography>}
          <Typography sx={{ position: 'absolute', left: 7, bottom: 5, px: 0.5, bgcolor: 'rgba(0,0,0,.68)', color: '#fff', fontSize: 8.5 }}>LIVE · 4:3 · reconstruction survey</Typography>
        </Box>
      </Box>
      <LinearProgress variant="determinate" value={progress * 100} sx={{ height: 5, mb: 0.45 }} />
      <Typography sx={{ color: 'text.secondary', fontSize: 9, textAlign: 'right', mb: 1.25 }}>{Math.round(progress * 100)}% {source === 'rows' ? 'reconstructed' : 'route completed'}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.75, mb: 1 }}>
        <Button variant="contained" disabled={status === 'completed'} startIcon={running ? <Pause /> : <PlayArrow />} onClick={() => setStatus(running ? 'paused' : 'running')} sx={{ fontSize: 11 }}>{running ? 'Pause' : 'Scan'}</Button>
        <Button variant="outlined" startIcon={<Replay />} onClick={reset} sx={{ fontSize: 11 }}>Reset</Button>
      </Box>
      <ToggleButtonGroup exclusive value={speed} onChange={(_, value) => value && setSpeed(value)} size="small" sx={{ width: '100%', '& .MuiToggleButton-root': { flex: 1, border: 0, py: 0.45, fontSize: 10 } }}>
        {[0.5, 1, 4].map((value) => <ToggleButton key={value} value={value}>{value}×</ToggleButton>)}
      </ToggleButtonGroup>
    </Box>
  );
}
