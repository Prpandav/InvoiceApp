export const formatRupees = (paise: number): string => {
  return (paise / 100).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  });
};

export const parseRupeesToPaise = (rupeesStr: string): number => {
  const cleanStr = rupeesStr.replace(/[^0-9.]/g, '');
  const floatVal = parseFloat(cleanStr);
  if (isNaN(floatVal)) return 0;
  return Math.round(floatVal * 100);
};

