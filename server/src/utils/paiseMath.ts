// server/src/utils/paiseMath.ts

/**
 * Converts standard Rupees to Paise (e.g., 100.50 -> 10050)
 */
export const rupeesToPaise = (rupees: number): number => {
  return Math.round(rupees * 100);
};

/**
 * Converts Paise to standard decimal Rupees (e.g., 10050 -> 100.50)
 */
export const paiseToRupees = (paise: number): string => {
  return (paise / 100).toFixed(2);
};

/**
 * Calculates GST tax component and rounds to nearest integer (paise)
 */
export const calculateTaxComponent = (taxableBasePaise: number, taxRatePercentage: number): number => {
  return Math.round((taxableBasePaise * taxRatePercentage) / 100);
};