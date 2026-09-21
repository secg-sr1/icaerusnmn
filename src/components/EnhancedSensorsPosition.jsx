import React, { useEffect, useState } from 'react';
import { Box } from '@react-three/drei';
import api from '../services/api';
import { useStore } from '../store/useStore';
import { getMarkerData } from '../utils/markerDataUtils';
import EnhancedMarker from './EnhancedMarker';

export default function EnhancedSensorsPosition({ onMarkerClick }) {
  const [markers, setMarkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const dateChange = useStore((state) => state.dateChange);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch marker positions
        const response = await api.get('/assets/6ecdf35a-22bf-40ec-a502-6a1a892c3eb5.json');
        const data = response.data;
        
        // Get health data for markers
        const markersWithData = await getMarkerData(dateChange);
        
        // Combine position data with health data
        const sensorsData = data.map(point => {
          const markerData = markersWithData.find(m => m.name === point.name);
          return {
            name: point.name,
            position: [point.X, point.Y, point.Z],
            type: 'sensor',
            metrics: markerData?.metrics || null
          };
        });

        setMarkers(sensorsData);
      } catch (err) {
        console.error('Fetch error:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dateChange]);

  if (loading) return <Box scale={[1, 1, 1]}><meshStandardMaterial color='red' /></Box>;
  if (error) return <Box scale={[1, 1, 1]}><meshStandardMaterial color='yellow' /></Box>;
  if (!markers.length) return <Box scale={[1, 1, 1]}><meshStandardMaterial color='blue' /></Box>;

  return (
    <>
      {markers.map((marker, index) => (
        <EnhancedMarker
          key={`sensor-${marker.name}-${index}`}
          position={marker.position}
          name={marker.name}
          type={marker.type}
          metrics={marker.metrics}
          onMarkerClick={onMarkerClick}
          dateChange={dateChange}
        />
      ))}
    </>
  );
}
