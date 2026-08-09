// Splits tax into CGST+SGST (same state) or IGST (different state)
// All amounts in paise, per your SRS's money convention
export function calculateTaxSplit(
  taxableAmountPaise: number,
  taxRatePercent: number,
  businessStateCode: string,
  placeOfSupplyStateCode: string
) {
  const totalTax = Math.round(taxableAmountPaise * (taxRatePercent / 100));

  if (businessStateCode === placeOfSupplyStateCode) {
    // Same state: split 50/50 between CGST and SGST
    const cgst = Math.round(totalTax / 2);
    const sgst = totalTax - cgst; // avoids losing a paisa to rounding
    return { cgst, sgst, igst: 0, totalTax: cgst + sgst };
  } else {
    // Different state: all tax goes to IGST
    return { cgst: 0, sgst: 0, igst: totalTax, totalTax };
  }
}

// Tax-inclusive pricing (FR 1.3): given a final price, back-calculate the base + tax
export function splitInclusivePrice(inclusivePricePaise: number, taxRatePercent: number) {
  const basePrice = Math.round(inclusivePricePaise / (1 + taxRatePercent / 100));
  const tax = inclusivePricePaise - basePrice;
  return { basePrice, tax };
}

// Rounds the grand total to the nearest rupee, returns the adjustment needed
export function calculateRoundOff(grandTotalPaise: number) {
  const roundedPaise = Math.round(grandTotalPaise / 100) * 100;
  const roundOffAdjustment = roundedPaise - grandTotalPaise;
  return { roundedTotal: roundedPaise, roundOffAdjustment };
}