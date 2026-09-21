/**
 * Utility functions for generating insights and recommendations for farmers
 */

import { parseISO, differenceInDays, differenceInWeeks, format } from 'date-fns';
import { getKPIData } from './kpiUtils';

/**
 * Calculate growth rate from plant height data
 */
export const calculateGrowthRate = (heights, dates) => {
  if (!heights || heights.length < 2) return null;
  
  const sortedData = dates.map((date, idx) => ({
    date: parseISO(date),
    height: heights[idx]
  })).sort((a, b) => a.date - b.date);
  
  const firstHeight = sortedData[0].height;
  const lastHeight = sortedData[sortedData.length - 1].height;
  const daysDiff = differenceInDays(
    sortedData[sortedData.length - 1].date,
    sortedData[0].date
  );
  
  if (daysDiff === 0) return 0;
  
  return ((lastHeight - firstHeight) / daysDiff) * 7; // cm per week
};

/**
 * Analyze sensor data and provide irrigation recommendations
 */
export const getIrrigationRecommendations = (soilMoisture, soilTemp, airTemp, sunlight) => {
  const recommendations = [];
  const urgency = [];
  
  // Soil moisture analysis
  if (soilMoisture < 20) {
    recommendations.push({
      type: 'irrigation',
      message: 'Soil moisture is critically low. Immediate irrigation recommended.',
      priority: 'high',
      action: 'Irrigate within 24 hours'
    });
    urgency.push('high');
  } else if (soilMoisture < 30) {
    recommendations.push({
      type: 'irrigation',
      message: 'Soil moisture is below optimal range. Consider irrigation soon.',
      priority: 'medium',
      action: 'Plan irrigation within 2-3 days'
    });
    urgency.push('medium');
  }
  
  // Temperature stress
  if (airTemp > 30 && soilMoisture < 40) {
    recommendations.push({
      type: 'irrigation',
      message: 'High temperature combined with low soil moisture may stress crops.',
      priority: 'high',
      action: 'Increase irrigation frequency'
    });
    urgency.push('high');
  }
  
  // Optimal conditions
  if (soilMoisture >= 40 && soilMoisture <= 60 && airTemp >= 18 && airTemp <= 25) {
    recommendations.push({
      type: 'maintenance',
      message: 'Environmental conditions are optimal. Maintain current irrigation schedule.',
      priority: 'low',
      action: 'Continue current practices'
    });
    urgency.push('low');
  }
  
  return {
    recommendations,
    overallUrgency: urgency.includes('high') ? 'high' : urgency.includes('medium') ? 'medium' : 'low'
  };
};

/**
 * Generate alerts based on thresholds
 */
export const generateAlerts = (kpiData, sensorData, dateChange) => {
  const alerts = [];
  
  if (!kpiData) return alerts;
  
  // Health alerts
  if (kpiData.healthiness.value < 70) {
    alerts.push({
      id: 'health-low',
      type: 'warning',
      title: 'Low Crop Health',
      message: `Crop healthiness is ${kpiData.healthiness.value}%, below optimal threshold.`,
      severity: kpiData.healthiness.value < 60 ? 'critical' : 'warning',
      date: dateChange,
      action: 'Review field conditions and consider treatment'
    });
  }
  
  // Disease risk alerts
  if (kpiData.riskDisease.value > 40) {
    alerts.push({
      id: 'disease-risk-high',
      type: 'disease',
      title: 'High Disease Risk',
      message: `Disease risk is ${kpiData.riskDisease.value}%. Monitor closely.`,
      severity: kpiData.riskDisease.value > 50 ? 'critical' : 'warning',
      date: dateChange,
      action: 'Consider preventive treatment'
    });
  }
  
  // Disease count alerts
  if (kpiData.diseases.value > 25) {
    alerts.push({
      id: 'disease-count-high',
      type: 'disease',
      title: 'Elevated Disease Count',
      message: `${kpiData.diseases.value} disease instances detected.`,
      severity: 'warning',
      date: dateChange,
      action: 'Inspect affected areas and apply treatment'
    });
  }
  
  // Sensor-based alerts
  if (sensorData) {
    if (sensorData['soil-moisture'] < 20) {
      alerts.push({
        id: 'soil-moisture-low',
        type: 'irrigation',
        title: 'Low Soil Moisture',
        message: `Soil moisture is ${sensorData['soil-moisture'].toFixed(1)}%.`,
        severity: 'critical',
        date: dateChange,
        action: 'Irrigate immediately'
      });
    }
    
    if (sensorData['air-temperature'] > 32) {
      alerts.push({
        id: 'temperature-high',
        type: 'weather',
        title: 'High Temperature',
        message: `Air temperature is ${sensorData['air-temperature'].toFixed(1)}°C.`,
        severity: 'warning',
        date: dateChange,
        action: 'Monitor for heat stress'
      });
    }
  }
  
  return alerts.sort((a, b) => {
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    return severityOrder[a.severity] - severityOrder[b.severity];
  });
};

/**
 * Calculate field area from point cloud data
 */
export const calculateFieldArea = (points) => {
  if (!points || points.length < 3) return null;
  
  // Simple approximation: bounding box area
  // For more accurate calculation, would need proper polygon area calculation
  const xCoords = points.map(p => p[0]);
  const yCoords = points.map(p => p[1]);
  
  const minX = Math.min(...xCoords);
  const maxX = Math.max(...xCoords);
  const minY = Math.min(...yCoords);
  const maxY = Math.max(...yCoords);
  
  const width = maxX - minX;
  const height = maxY - minY;
  
  // Assuming coordinates are in meters
  const areaM2 = width * height;
  const areaHectares = areaM2 / 10000;
  
  return {
    areaM2: areaM2.toFixed(2),
    areaHectares: areaHectares.toFixed(2),
    width: width.toFixed(2),
    height: height.toFixed(2)
  };
};

/**
 * Determine growth stage based on plant height and health
 */
export const determineGrowthStage = (height, healthiness, daysSincePlanting) => {
  if (!height || !daysSincePlanting) return null;
  
  // Simplified growth stage determination
  if (height < 0.3) return { stage: 'Seedling', stageNumber: 1 };
  if (height < 0.6) return { stage: 'Vegetative', stageNumber: 2 };
  if (height < 1.0) return { stage: 'Flowering', stageNumber: 3 };
  if (height < 1.5) return { stage: 'Fruiting', stageNumber: 4 };
  return { stage: 'Maturation', stageNumber: 5 };
};

/**
 * Generate actionable recommendations
 */
export const generateRecommendations = (kpiData, sensorData, growthRate, dateChange) => {
  const recommendations = [];
  
  // Health-based recommendations
  if (kpiData && kpiData.healthiness.value < 75) {
    recommendations.push({
      category: 'Health',
      priority: kpiData.healthiness.value < 65 ? 'high' : 'medium',
      title: 'Improve Crop Health',
      description: 'Crop health is below optimal. Consider:',
      actions: [
        'Review fertilization schedule',
        'Check for nutrient deficiencies',
        'Inspect for pest damage',
        'Consider soil testing'
      ],
      estimatedImpact: 'High'
    });
  }
  
  // Disease management
  if (kpiData && kpiData.riskDisease.value > 35) {
    recommendations.push({
      category: 'Disease Management',
      priority: kpiData.riskDisease.value > 45 ? 'high' : 'medium',
      title: 'Disease Prevention',
      description: 'Elevated disease risk detected. Recommended actions:',
      actions: [
        'Apply preventive fungicide',
        'Improve air circulation',
        'Remove affected plant material',
        'Monitor closely for spread'
      ],
      estimatedImpact: 'High'
    });
  }
  
  // Irrigation recommendations
  if (sensorData && sensorData['soil-moisture']) {
    const irrigation = getIrrigationRecommendations(
      sensorData['soil-moisture'],
      sensorData['soil-temperature'],
      sensorData['air-temperature'],
      sensorData['sunlight']
    );
    recommendations.push(...irrigation.recommendations.map(rec => ({
      category: 'Irrigation',
      priority: rec.priority,
      title: rec.type === 'irrigation' ? 'Water Management' : 'Maintenance',
      description: rec.message,
      actions: [rec.action],
      estimatedImpact: rec.priority === 'high' ? 'High' : 'Medium'
    })));
  }
  
  // Growth optimization
  if (growthRate && growthRate < 0.05) {
    recommendations.push({
      category: 'Growth',
      priority: 'medium',
      title: 'Slow Growth Rate',
      description: 'Plant growth rate is slower than expected. Consider:',
      actions: [
        'Review nutrient levels',
        'Check soil pH',
        'Ensure adequate water supply',
        'Consider growth stimulants'
      ],
      estimatedImpact: 'Medium'
    });
  }
  
  return recommendations.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
};

/**
 * Calculate trend direction
 */
export const calculateTrend = (currentValue, previousValue) => {
  if (previousValue === null || previousValue === undefined) return 'stable';
  
  const change = currentValue - previousValue;
  const percentChange = (change / previousValue) * 100;
  
  if (percentChange > 5) return { direction: 'increasing', percentChange: percentChange.toFixed(1) };
  if (percentChange < -5) return { direction: 'decreasing', percentChange: Math.abs(percentChange).toFixed(1) };
  return { direction: 'stable', percentChange: Math.abs(percentChange).toFixed(1) };
};

/**
 * Predict disease risk based on historical data
 */
export const predictDiseaseRisk = (currentRisk, trend, weatherConditions) => {
  let predictedRisk = currentRisk;
  
  // Adjust based on trend
  if (trend.direction === 'increasing') {
    predictedRisk += 5;
  } else if (trend.direction === 'decreasing') {
    predictedRisk -= 3;
  }
  
  // Weather adjustments
  if (weatherConditions) {
    if (weatherConditions.humidity > 80) predictedRisk += 5;
    if (weatherConditions.temperature > 25 && weatherConditions.humidity > 70) predictedRisk += 8;
  }
  
  return Math.min(100, Math.max(0, Math.round(predictedRisk)));
};
