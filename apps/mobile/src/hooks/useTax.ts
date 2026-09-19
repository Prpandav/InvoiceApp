import { useCallback } from 'react';
import { calculateItemTax } from '../utils/taxCalculator';
import { useAuth } from './useAuth';

export const useTax = () => {
  const { activeBusiness } = useAuth();
  const businessStateCode = activeBusiness?.stateCode || '24';

  const getTaxBreakdown = useCallback((
    unitPrice: number,
    qty: number,
    discount: number,
    taxRate: number,
    partyStateCode?: string
  ) => {
    return calculateItemTax(
      unitPrice,
      qty,
      discount,
      taxRate,
      businessStateCode,
      partyStateCode || businessStateCode
    );
  }, [businessStateCode]);

  return { getTaxBreakdown, businessStateCode };
};