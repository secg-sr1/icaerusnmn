import api from '../services/api';
import { getKPIData } from './kpiUtils';

/**
 * Fetch all marker positions from leaves and sensors
 */
export const fetchAllMarkers = async () => {
  try {
    const [leavesResponse, sensorsResponse] = await Promise.all([
      api.get('/assets/c5103473-6821-421a-99eb-b9b1aedb5856.json'),
      api.get('/assets/6ecdf35a-22bf-40ec-a502-6a1a892c3eb5.json')
    ]);

    const leaves = leavesResponse.data.map(point => ({
      name: point.name,
      position: [point.X, point.Y, point.Z],
      type: 'leaf'
    }));

    const sensors = sensorsResponse.data.map(point => ({
      name: point.name,
      position: [point.X, point.Y, point.Z],
      type: 'sensor'
    }));

    return [...leaves, ...sensors];
  } catch (error) {
    console.error('Error fetching markers:', error);
    return [];
  }
};

/**
 * Get marker data with health metrics for a specific date
 */
export const getMarkerData = async (dateString) => {
  const markers = await fetchAllMarkers();
  
  // Generate synthetic health data for each marker based on date
  // In a real app, this would come from an API
  return markers.map(marker => {
    // Use marker name as seed for consistent data
    const seed = marker.name.charCodeAt(0) * 100 + (marker.name.charCodeAt(1) || 0);
    const dateSeed = dateString ? new Date(dateString).getTime() : 0;
    const combinedSeed = seed + dateSeed;
    
    const healthiness = 60 + (combinedSeed % 35); // 60-95%
    const riskDisease = 15 + (combinedSeed % 30); // 15-45%
    const diseaseCount = Math.floor((combinedSeed % 8)); // 0-7
    
    return {
      ...marker,
      metrics: {
        healthiness,
        riskDisease,
        diseaseCount,
        vari: 0.5 + (combinedSeed % 50) / 100, // 0.5-1.0
        ndvi: 0.4 + (combinedSeed % 60) / 100 // 0.4-1.0
      }
    };
  });
};

/**
 * Find marker by name
 */
export const findMarkerByName = async (markerName, dateString) => {
  const markers = await getMarkerData(dateString);
  return markers.find(m => m.name.toUpperCase() === markerName.toUpperCase());
};

/**
 * Find marker with maximum healthiness
 */
export const findHealthiestMarker = async (dateString) => {
  const markers = await getMarkerData(dateString);
  if (markers.length === 0) return null;
  
  return markers.reduce((max, marker) => 
    marker.metrics.healthiness > max.metrics.healthiness ? marker : max
  );
};

/**
 * Find marker with minimum healthiness (most diseased)
 */
export const findMostDiseasedMarker = async (dateString) => {
  const markers = await getMarkerData(dateString);
  if (markers.length === 0) return null;
  
  return markers.reduce((min, marker) => 
    marker.metrics.healthiness < min.metrics.healthiness ? marker : min
  );
};

/**
 * Find marker with maximum disease count
 */
export const findMarkerWithMostDiseases = async (dateString) => {
  const markers = await getMarkerData(dateString);
  if (markers.length === 0) return null;
  
  return markers.reduce((max, marker) => 
    marker.metrics.diseaseCount > max.metrics.diseaseCount ? marker : max
  );
};

/**
 * Filter markers by healthiness threshold
 */
export const filterMarkersByHealthiness = async (dateString, minHealthiness = 0, maxHealthiness = 100) => {
  const markers = await getMarkerData(dateString);
  return markers.filter(marker => 
    marker.metrics.healthiness >= minHealthiness && 
    marker.metrics.healthiness <= maxHealthiness
  );
};

/**
 * Filter markers by disease count
 */
export const filterMarkersByDiseaseCount = async (dateString, minCount = 0, maxCount = Infinity) => {
  const markers = await getMarkerData(dateString);
  return markers.filter(marker => 
    marker.metrics.diseaseCount >= minCount && 
    marker.metrics.diseaseCount <= maxCount
  );
};

/**
 * Get markers in a spatial region (north, south, east, west, center)
 */
export const getMarkersInRegion = async (dateString, region) => {
  const markers = await getMarkerData(dateString);
  
  if (markers.length === 0) return [];
  
  // Calculate field boundaries
  const xCoords = markers.map(m => m.position[0]);
  const yCoords = markers.map(m => m.position[1]);
  const zCoords = markers.map(m => m.position[2]);
  
  const minX = Math.min(...xCoords);
  const maxX = Math.max(...xCoords);
  const minY = Math.min(...yCoords);
  const maxY = Math.max(...yCoords);
  const minZ = Math.min(...zCoords);
  const maxZ = Math.max(...zCoords);
  
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const centerZ = (minZ + maxZ) / 2;
  
  const threshold = 0.3; // 30% from center
  
  switch (region.toLowerCase()) {
    case 'north':
      return markers.filter(m => m.position[1] > centerY + (maxY - centerY) * threshold);
    case 'south':
      return markers.filter(m => m.position[1] < centerY - (centerY - minY) * threshold);
    case 'east':
      return markers.filter(m => m.position[0] > centerX + (maxX - centerX) * threshold);
    case 'west':
      return markers.filter(m => m.position[0] < centerX - (centerX - minX) * threshold);
    case 'center':
      return markers.filter(m => {
        const distX = Math.abs(m.position[0] - centerX) / (maxX - minX);
        const distY = Math.abs(m.position[1] - centerY) / (maxY - minY);
        const distZ = Math.abs(m.position[2] - centerZ) / (maxZ - minZ);
        return (distX + distY + distZ) / 3 < 0.2; // Within 20% of center
      });
    default:
      return markers;
  }
};

/**
 * Calculate center point of multiple markers
 */
export const calculateCenterPoint = (markers) => {
  if (markers.length === 0) return [0, 0, 0];
  
  const sum = markers.reduce((acc, marker) => {
    return [
      acc[0] + marker.position[0],
      acc[1] + marker.position[1],
      acc[2] + marker.position[2]
    ];
  }, [0, 0, 0]);
  
  return [
    sum[0] / markers.length,
    sum[1] / markers.length,
    sum[2] / markers.length
  ];
};
