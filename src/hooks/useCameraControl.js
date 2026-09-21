import { useRef, useCallback } from 'react';
import * as THREE from 'three';

/**
 * Hook for controlling camera in React Three Fiber scene
 * Provides functions to animate camera to specific positions
 */
export const useCameraControl = () => {
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const animationRef = useRef(null);
  const isAnimatingRef = useRef(false);

  /**
   * Set camera reference
   */
  const setCamera = useCallback((camera) => {
    cameraRef.current = camera;
  }, []);

  /**
   * Set controls reference (OrbitControls)
   */
  const setControls = useCallback((controls) => {
    controlsRef.current = controls;
  }, []);

  /**
   * Easing function for smooth animation
   */
  const easeInOutCubic = (t) => {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };

  /**
   * Animate camera to target position
   */
  const animateToPosition = useCallback((
    targetPosition,
    targetLookAt = null,
    options = {}
  ) => {
    if (!cameraRef.current || !controlsRef.current) {
      console.warn('Camera or controls not set');
      return Promise.resolve();
    }

    // Cancel any existing animation
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    if (isAnimatingRef.current) {
      return Promise.resolve();
    }

    const {
      duration = 2000,
      onStart = null,
      onUpdate = null,
      onComplete = null
    } = options;

    const camera = cameraRef.current;
    const controls = controlsRef.current;

    const startPosition = new THREE.Vector3().copy(camera.position);
    const startTarget = new THREE.Vector3().copy(controls.target);
    
    const endPosition = new THREE.Vector3(...targetPosition);
    const endTarget = targetLookAt 
      ? new THREE.Vector3(...targetLookAt)
      : new THREE.Vector3(...targetPosition);

    const startTime = performance.now();
    isAnimatingRef.current = true;

    if (onStart) onStart();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeInOutCubic(progress);

      // Interpolate position
      camera.position.lerpVectors(startPosition, endPosition, easedProgress);
      
      // Interpolate target
      controls.target.lerpVectors(startTarget, endTarget, easedProgress);
      controls.update();

      if (onUpdate) {
        onUpdate(easedProgress);
      }

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        isAnimatingRef.current = false;
        animationRef.current = null;
        if (onComplete) onComplete();
      }
    };

    animationRef.current = requestAnimationFrame(animate);

    return new Promise((resolve) => {
      const checkComplete = () => {
        if (!isAnimatingRef.current) {
          resolve();
        } else {
          setTimeout(checkComplete, 50);
        }
      };
      checkComplete();
    });
  }, []);

  /**
   * Focus camera on a specific marker position
   */
  const focusOnMarker = useCallback(async (
    markerPosition,
    options = {}
  ) => {
    const {
      distance = 15,
      height = 10,
      angle = Math.PI / 4,
      ...animationOptions
    } = options;

    const [x, y, z] = markerPosition;
    
    // Calculate camera position relative to marker
    const cameraX = x + distance * Math.cos(angle);
    const cameraY = y + height;
    const cameraZ = z + distance * Math.sin(angle);

    return animateToPosition(
      [cameraX, cameraY, cameraZ],
      markerPosition,
      animationOptions
    );
  }, [animateToPosition]);

  /**
   * Focus camera on multiple markers (overview)
   */
  const focusOnMarkers = useCallback(async (
    markerPositions,
    options = {}
  ) => {
    if (markerPositions.length === 0) return Promise.resolve();

    const {
      padding = 5,
      height = 20,
      ...animationOptions
    } = options;

    // Calculate bounding box
    const xs = markerPositions.map(p => p[0]);
    const ys = markerPositions.map(p => p[1]);
    const zs = markerPositions.map(p => p[2]);

    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const centerZ = (minZ + maxZ) / 2;

    const width = maxX - minX + padding * 2;
    const depth = maxZ - minZ + padding * 2;
    const maxDim = Math.max(width, depth);

    // Calculate camera distance to fit all markers
    const fov = 75; // Field of view
    const distance = maxDim / (2 * Math.tan((fov * Math.PI / 180) / 2));

    const cameraX = centerX;
    const cameraY = centerY + height;
    const cameraZ = centerZ + distance;

    return animateToPosition(
      [cameraX, cameraY, cameraZ],
      [centerX, centerY, centerZ],
      animationOptions
    );
  }, [animateToPosition]);

  /**
   * Reset camera to default position
   */
  const resetCamera = useCallback((options = {}) => {
    const defaultPosition = options.position || [50, 30, -50];
    const defaultTarget = options.target || [0, 0, 0];
    
    return animateToPosition(defaultPosition, defaultTarget, {
      duration: options.duration || 2000,
      ...options
    });
  }, [animateToPosition]);

  /**
   * Stop current animation
   */
  const stopAnimation = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    isAnimatingRef.current = false;
  }, []);

  /**
   * Check if camera is currently animating
   */
  const isAnimating = useCallback(() => {
    return isAnimatingRef.current;
  }, []);

  // Create a camera control object with methods
  const cameraControl = {
    setCamera,
    setControls,
    animateToPosition,
    focusOnMarker,
    focusOnMarkers,
    resetCamera,
    stopAnimation,
    isAnimating
  };

  return cameraControl;
};
