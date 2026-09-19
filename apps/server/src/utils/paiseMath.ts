// server/src/utils/paiseMath.ts

/**
 * Converts standard Rupees to Paise (e.g., 100.50 -> 10050)
 * Safely handles string numbers coming from API bodies
 */
export const rupeesToPaise = (rupees: number | string): number => {
  const parsed = Number(rupees) || 0;
  return Math.round(parsed * 100);
};

/**
 * Converts Paise to standard decimal Rupees (e.g., 10050 -> 100.50)
 * Returns a string perfectly formatted for CSVs and UI display
 */
export const paiseToRupees = (paise: number | bigint): string => {
  const parsed = Number(paise) || 0;
  return (parsed / 100).toFixed(2);
};

/**
 * Calculates GST tax component and rounds to nearest integer (paise)
 */
export const calculateTaxComponent = (taxableBasePaise: number | string, taxRatePercentage: number | string): number => {
  const base = Number(taxableBasePaise) || 0;
  const rate = Number(taxRatePercentage) || 0;
  return Math.round((base * rate) / 100);
};