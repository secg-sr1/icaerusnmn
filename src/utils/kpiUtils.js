import { parseISO, isValid, differenceInDays, subDays, format } from 'date-fns';

const EPOCH = new Date(2020, 0, 1);

/** Raw KPI values derived deterministically from calendar date (dummy data). */
function getKPIValuesForDate(dateString) {
  const date = parseISO(dateString);
  if (!isValid(date)) return null;
  const daysSinceEpoch = differenceInDays(date, EPOCH);
  const seed = daysSinceEpoch;
  return {
    healthiness: 70 + (seed % 16),
    riskDisease: 25 + (seed % 16),
    diseases: 15 + (seed % 11),
  };
}

function pctChange(current, previous) {
  if (previous === 0) return '0.0';
  return Math.abs(((current - previous) / previous) * 100).toFixed(1);
}

/**
 * Dummy KPI data for a given date.
 * `change` / `changePercent` are vs the previous calendar day (same formula), so deltas are coherent.
 */
export const getKPIData = (dateString) => {
  try {
    const date = parseISO(dateString);
    if (!isValid(date)) return null;

    const current = getKPIValuesForDate(dateString);
    if (!current) return null;

    const prevDateStr = format(subDays(date, 1), 'yyyy-MM-dd');
    const previous = getKPIValuesForDate(prevDateStr);
    if (!previous) return null;

    const healthinessChange = current.healthiness - previous.healthiness;
    const riskChange = current.riskDisease - previous.riskDisease;
    const diseasesChange = current.diseases - previous.diseases;

    return {
      healthiness: {
        value: current.healthiness,
        change: healthinessChange,
        changePercent: pctChange(current.healthiness, previous.healthiness),
      },
      riskDisease: {
        value: current.riskDisease,
        change: riskChange,
        changePercent: pctChange(current.riskDisease, previous.riskDisease),
      },
      diseases: {
        value: current.diseases,
        change: diseasesChange,
        changePercent: pctChange(current.diseases, previous.diseases),
      },
    };
  } catch {
    return null;
  }
};

/**
 * Calculate risk score and determine if status is RISK or SAFE
 * Scoring system:
 * - Healthiness: < 75% = risk factor
 * - Risk Disease: > 30% = risk factor  
 * - Diseases: > 20 = risk factor
 * 
 * Returns: 'RISK' or 'SAFE'
 */
export const calculateRiskStatus = (kpiData) => {
  if (!kpiData) return 'SAFE';
  
  const { healthiness, riskDisease, diseases } = kpiData;
  
  let riskScore = 0;
  
  // Healthiness check: < 75% adds to risk
  if (healthiness.value < 75) {
    riskScore += 1;
  }
  
  // Risk Disease check: > 30% adds to risk
  if (riskDisease.value > 30) {
    riskScore += 1;
  }
  
  // Diseases check: > 20 adds to risk
  if (diseases.value > 20) {
    riskScore += 1;
  }
  
  // If 2 or more risk factors, consider it RISK
  return riskScore >= 2 ? 'RISK' : 'SAFE';
};
