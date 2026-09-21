import React, { useState, useRef } from 'react';
import { Sphere, Octahedron } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getMarkerData } from '../utils/markerDataUtils';
import { useStore } from '../store/useStore';

/**
 * Get color based on marker type - minimalistic approach
 */
const getMarkerColor = (type) => {
  return type === 'leaf' ? '#fa2323' : '#2380fa'; // Red for leaves, Blue for sensors
};

/**
 * Get marker size - minimalistic, consistent size
 */
const getMarkerSize = () => {
  return 0.5; // Minimalistic size
};

/**
 * Enhanced Marker Component with health-based visualization
 */
export default function EnhancedMarker({ 
  position, 
  name, 
  type, 
  metrics, 
  onMarkerClick,
  dateChange 
}) {
  const [hovered, setHovered] = useState(false);
  const meshRef = useRef();
  const ringRef = useRef();
  const highlightedMarkers = useStore((state) => state.highlightedMarkers);
  const isHighlighted = highlightedMarkers.includes(name);

  const healthiness = metrics?.healthiness || 75;
  const markerColor = getMarkerColor(type);
  const markerSize = getMarkerSize();

  // Hover and highlight effects
  useFrame((state) => {
    if (meshRef.current) {
      const baseScale = isHighlighted ? 1.4 : 1.0;
      const hoverScale = hovered ? 1.25 : 1.0;
      const targetScale = baseScale * hoverScale;
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.2);
    }
    
    // Pulsing ring animation for highlighted markers
    if (ringRef.current && isHighlighted) {
      const time = state.clock.getElapsedTime();
      const pulse = Math.sin(time * 2) * 0.1 + 1;
      ringRef.current.scale.setScalar(pulse);
    }
  });

  const handleClick = (e) => {
    e.stopPropagation();
    if (onMarkerClick) {
      onMarkerClick(name, position);
    }
  };

  const handlePointerOver = (e) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e) => {
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = 'auto';
  };

  return (
    <group position={position}>
      {/* Highlight ring for highlighted markers */}
      {isHighlighted && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[markerSize * 2, markerSize * 2.3, 32]} />
          <meshStandardMaterial
            color={markerColor}
            transparent
            opacity={0.5}
            side={THREE.DoubleSide}
            emissive={markerColor}
            emissiveIntensity={0.3}
          />
        </mesh>
      )}

      {/* Minimalistic marker - Clean, simple sphere */}
      <mesh
        ref={meshRef}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {type === 'leaf' ? (
          <Sphere args={[markerSize, 8, 8]} />
        ) : (
          <Octahedron args={[markerSize]} />
        )}
        <meshStandardMaterial
          color={markerColor}
          emissive={(hovered || isHighlighted) ? markerColor : '#000000'}
          emissiveIntensity={(hovered || isHighlighted) ? (isHighlighted ? 0.4 : 0.1) : 0}
          metalness={0}
          roughness={0.9}
          transparent={false}
          flatShading={false}
        />
      </mesh>

      {/* Minimalistic label badge - always visible */}
      <Html
        center
        distanceFactor={28}
        style={{
          pointerEvents: 'none'
        }}
      >
        <div
          style={{
            background: markerColor,
            color: 'white',
            padding: '8px 14px',
            borderRadius: '6px',
            fontSize: '20px',
            fontWeight: '500',
            fontFamily: 'Manrope, sans-serif',
            whiteSpace: 'nowrap',
            boxShadow: isHighlighted 
              ? `0 0 12px ${markerColor}, 0 2px 6px rgba(0,0,0,0.4)` 
              : '0 2px 6px rgba(0,0,0,0.4)',
            border: isHighlighted ? `2px solid ${markerColor}` : 'none',
            transform: `translateY(-120%) scale(${
              hovered ? 1.1 : (isHighlighted ? 1.05 : 1)
            })`,
            transition: 'all 0.2s ease',
            lineHeight: '1.4'
          }}
        >
          {name}
          {metrics && (
            <div style={{ 
              fontSize: '13px', 
              opacity: 0.95, 
              marginTop: '3px',
              fontWeight: '400'
            }}>
              H: {healthiness}%
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}
