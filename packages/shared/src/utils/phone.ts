// Validate standard 10-digit Indian mobile numbers
export const isValidIndianPhone = (phone: string): boolean => {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  return /^[6-9]\d{9}$/.test(cleanPhone);
};

// Format raw digits into 5-5 grouped mobile number format
export const formatIndianPhone = (phone: string): string => {
  const digits = phone.replace(/\D/g, '').slice(0, 10);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)} ${digits.slice(5)}`;
};

// Validate 15-character alphanumeric Indian GSTIN pattern
export const isValidGSTIN = (gstin: string): boolean => {
  const regex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return regex.test(gstin.trim().toUpperCase());
};

// Extract 2-digit state code prefix from GSTIN string
export const extractStateCodeFromGSTIN = (gstin: string): string => {
  if (gstin.length >= 2) {
    const code = gstin.slice(0, 2);
    if (!isNaN(Number(code))) return code;
  }
  return '24'; // Fallback default state code
};

