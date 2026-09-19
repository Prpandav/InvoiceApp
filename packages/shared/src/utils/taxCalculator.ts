export interface TaxResult {
  taxableBasePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
  grandTotalPaise: number;
}

export const calculateItemTax = (
  unitPricePaise: number,
  quantity: number,
  discountPaise: number,
  taxRatePercent: number,
  businessStateCode: string,
  partyStateCode: string = '24' // Defaulting to local if unregistered
): TaxResult => {
  const isInterState = businessStateCode !== partyStateCode;
  
  const totalBeforeDiscount = Math.round(unitPricePaise * quantity);
  const taxableBasePaise = Math.max(0, totalBeforeDiscount - discountPaise);
  
  const totalTaxPaise = Math.round((taxableBasePaise * taxRatePercent) / 100);
  
  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  if (isInterState) {
    igstPaise = totalTaxPaise;
  } else {
    // Split equally for Intra-state
    cgstPaise = Math.round(totalTaxPaise / 2);
    sgstPaise = totalTaxPaise - cgstPaise; // Ensures no 1-paise rounding leaks
  }

  return {
    taxableBasePaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    totalTaxPaise,
    grandTotalPaise: taxableBasePaise + totalTaxPaise,
  };
};

