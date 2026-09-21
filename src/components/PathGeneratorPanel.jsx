import React, { useEffect, useRef, useState } from 'react';
import { Box, Button, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { CameraAlt, Pause, PlayArrow, Replay } from '@mui/icons-material';
import { useStore } from '../store/useStore';
import DroneCameraFeed from './DroneCameraFeed';

export default function PathGeneratorPanel({ pointCloud, darkMode }) {
  const status = useStore((state) => state.pathGeneratorStatus);
  const setStatus = useStore((state) => state.setPathGeneratorStatus);
  const speed = useStore((state) => state.pathGeneratorSpeed);
  const setSpeed = useStore((state) => state.setPathGeneratorSpeed);
  const reset = useStore((state) => state.resetPathGenerator);
  const telemetry = useStore((state) => state.pathGeneratorTelemetry);
  const route = useStore((state) => state.pathGeneratorRoute);
  const running = status === 'running';
  const [rosMessages, setRosMessages] = useState([]);
  const logRef = useRef();

  useEffect(() => {
    if (!telemetry.position) return;
    if (telemetry.progress === 0) {
      setRosMessages([{ sequence: 0, position: telemetry.position, heading: telemetry.heading || 0 }]);
      return;
    }
    setRosMessages((previous) => {
      const last = previous.at(-1);
      if (last && last.position.every((value, index) => Math.abs(value - telemetry.position[index]) < 0.01)) return previous;
      return [...previous.slice(-119), { sequence: (last?.sequence ?? 0) + 1, position: telemetry.position, heading: telemetry.heading || 0 }];
    });
  }, [telemetry]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [rosMessages]);

  const rosLog = rosMessages.map(({ sequence, position, heading }) => [
    `--- # pose ${sequence}`,
    'header: {frame_id: map}',
    'pose:',
    `  position: {x: ${position[0].toFixed(3)}, y: ${position[1].toFixed(3)}, z: ${position[2].toFixed(3)}}`,
    `  orientation_yaw: ${heading.toFixed(4)}`,
  ].join('\n')).join('\n');
  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1.5 }}>
      <Typography sx={{ fontSize: 14, fontWeight: 500 }}>Between-row path generator</Typography>
      <Typography sx={{ color: 'text.secondary', fontSize: 10, mt: 0.4, mb: 1.5 }}>Parcel-masked rows · nearest-row zigzag optimization</Typography>
      <Box sx={{ mb: 1.4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.55 }}>
          <Typography sx={{ fontSize: 10, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}><CameraAlt sx={{ fontSize: 13 }} /> Drone camera</Typography>
          <Typography sx={{ fontSize: 9, color: running ? 'success.main' : 'text.secondary' }}>{running ? 'LIVE · NADIR' : 'STANDBY'}</Typography>
        </Box>
        <Box sx={{ position: 'relative', width: '100%', aspectRatio: '4 / 3', overflow: 'hidden', bgcolor: '#171a18', boxShadow: 'inset 0 0 0 1px rgba(128,128,128,.35)' }}>
          {(running || telemetry.progress > 0) && <DroneCameraFeed pointCloud={pointCloud} darkMode={darkMode} telemetrySource="path" />}
          <Box sx={{ position: 'absolute', inset: 10, border: '1px solid rgba(255,255,255,.7)', '&::before': { content: '""', position: 'absolute', left: '50%', top: 0, bottom: 0, borderLeft: '1px solid rgba(255,255,255,.18)' }, '&::after': { content: '""', position: 'absolute', top: '50%', left: 0, right: 0, borderTop: '1px solid rgba(255,255,255,.18)' } }} />
          {!running && telemetry.progress === 0 && <Typography sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'rgba(255,255,255,.58)', fontSize: 9, letterSpacing: 1 }}>CAMERA OFF</Typography>}
          <Typography sx={{ position: 'absolute', left: 7, bottom: 5, px: 0.5, bgcolor: 'rgba(0,0,0,.68)', color: '#fff', fontSize: 8.5 }}>MAVIC 3M · NADIR · MAP FRAME</Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.75, mb: 1 }}>
        <Button variant="contained" disabled={status === 'completed'} startIcon={running ? <Pause /> : <PlayArrow />} onClick={() => setStatus(running ? 'paused' : 'running')} sx={{ fontSize: 11 }}>{running ? 'Pause' : status === 'paused' ? 'Resume' : 'Simulate'}</Button>
        <Button variant="outlined" startIcon={<Replay />} onClick={reset} sx={{ fontSize: 11 }}>Reset</Button>
      </Box>
      <ToggleButtonGroup exclusive value={speed} onChange={(_, value) => value && setSpeed(value)} size="small" sx={{ width: '100%', mb: 1.25, '& .MuiToggleButton-root': { flex: 1, border: 0, py: 0.45, fontSize: 10 } }}>
        {[0.5, 1, 4].map((value) => <ToggleButton key={value} value={value}>{value}×</ToggleButton>)}
      </ToggleButtonGroup>
      <Box sx={{ display: 'flex', gap: 1.5, color: 'text.secondary' }}>
        <Typography sx={{ fontSize: 9 }}><Box component="span" sx={{ color: '#35a76f' }}>●</Box> Start</Typography>
        <Typography sx={{ fontSize: 9 }}><Box component="span" sx={{ color: '#ef9844' }}>●</Box> Flown</Typography>
        <Typography sx={{ fontSize: 9 }}><Box component="span" sx={{ color: 'primary.main' }}>━</Box> Generated path</Typography>
      </Box>
      <Box sx={{ mt: 1.5, pt: 1.25, borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.6 }}>
          <Typography sx={{ fontSize: 10.5, fontWeight: 600 }}>ROS route log</Typography>
          <Typography sx={{ fontSize: 9, color: running ? 'success.main' : 'text.secondary' }}>{running ? 'STREAMING' : 'PAUSED'} · {route.length} planned poses</Typography>
        </Box>
        <Box ref={logRef} component="pre" aria-live="polite" aria-label="Live ROS-readable generated route coordinates" sx={{ m: 0, p: 1, maxHeight: 190, overflow: 'auto', bgcolor: 'action.hover', color: 'text.secondary', border: 1, borderColor: 'divider', fontFamily: 'monospace', fontSize: 8.5, lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>
          {`# platform: DJI Mavic 3M\n# topic: /mavic_3m/path_pose\n# type: geometry_msgs/PoseStamped\n# coordinate_frame: map\n# altitude_reference: point-cloud surface\n${rosLog || '# Waiting for generated route…'}`}
        </Box>
      </Box>
    </Box>
  );
}
