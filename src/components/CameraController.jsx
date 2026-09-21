import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

/**
 * Camera Controller component that exposes camera controls to parent
 * This component manages the OrbitControls and provides refs for camera control
 */
export default function CameraController({ onCameraReady, onControlsReady }) {
  const { camera } = useThree();
  const controlsRef = useRef();

  useEffect(() => {
    if (camera && onCameraReady) {
      onCameraReady(camera);
    }
  }, [camera, onCameraReady]);

  const handleControlsReady = (controls) => {
    if (controls && onControlsReady) {
      onControlsReady(controls);
    }
  };

  return (
    <OrbitControls
      ref={(ref) => {
        controlsRef.current = ref;
        if (ref) {
          handleControlsReady(ref);
        }
      }}
      enableDamping
      dampingFactor={0.05}
      minDistance={5}
      maxDistance={200}
      minPolarAngle={0}
      maxPolarAngle={Math.PI / 2}
    />
  );
}
