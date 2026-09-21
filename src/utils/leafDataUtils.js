/**
 * Utility functions for generating consistent dummy data for leaves and health charts
 * Values are generated deterministically based on image ID to ensure consistency
 */

/**
 * Simple hash function to convert string to number
 * @param {string} str - String to hash
 * @returns {number} - Hash value
 */
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

/**
 * Generate consistent healthiness value for leaves page (80-100%)
 * @param {string} imageId - Image ID
 * @returns {number} - Healthiness percentage
 */
export function getLeafHealthiness(imageId) {
  if (!imageId) return 85; // Default value
  
  const hash = hashString(imageId);
  // Generate value between 80-100%
  return 80 + (hash % 21);
}

/**
 * Generate consistent VARI value for leaves page (0.70-0.90)
 * @param {string} imageId - Image ID
 * @returns {string} - VARI value formatted to 2 decimal places
 */
export function getLeafVARI(imageId) {
  if (!imageId) return '0.75'; // Default value
  
  const hash = hashString(imageId + 'vari'); // Different hash for VARI
  // Generate value between 0.70-0.90
  const value = 0.70 + ((hash % 2000) / 10000);
  return value.toFixed(2);
}

/**
 * Generate consistent healthiness value for health page
 * Uses the same value as leaves page to ensure consistency
 * @param {string} imageId - Image ID
 * @returns {number} - Healthiness percentage (same as leaves page: 80-100%)
 */
export function getHealthHealthiness(imageId) {
  // Use the exact same function as leaves page to ensure identical values
  return getLeafHealthiness(imageId);
}

/**
 * Generate consistent VARI value for health page
 * Uses the same value as leaves page to ensure consistency
 * @param {string} imageId - Image ID
 * @returns {string} - VARI value formatted to 2 decimal places (same as leaves page)
 */
export function getHealthVARI(imageId) {
  // Use the exact same function as leaves page to ensure identical values
  return getLeafVARI(imageId);
}
