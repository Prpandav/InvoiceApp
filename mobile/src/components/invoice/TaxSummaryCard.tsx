import React from 'react';
import { View, Text } from 'react-native';
import { formatRupees } from '../../utils/currency';

interface TaxSummaryCardProps {
  subtotalPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  discountPaise: number;
  grandTotalPaise: number;
}

export const TaxSummaryCard: React.FC<TaxSummaryCardProps> = ({
  subtotalPaise,
  cgstPaise,
  sgstPaise,
  igstPaise,
  discountPaise,
  grandTotalPaise,
}) => {
  return (
    <View className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-4">
      <Text className="text-xs font-bold text-ink-secondary uppercase tracking-wider mb-2">
        Bill Summary
      </Text>

      <View className="flex-row justify-between py-1">
        <Text className="text-sm text-ink-secondary">Taxable Subtotal</Text>
        <Text className="text-sm font-medium text-ink-primary">{formatRupees(subtotalPaise)}</Text>
      </View>

      {discountPaise > 0 && (
        <View className="flex-row justify-between py-1">
          <Text className="text-sm text-danger">Discount</Text>
          <Text className="text-sm font-medium text-danger">-{formatRupees(discountPaise)}</Text>
        </View>
      )}

      {cgstPaise > 0 && (
        <View className="flex-row justify-between py-1">
          <Text className="text-sm text-ink-secondary">CGST</Text>
          <Text className="text-sm font-medium text-ink-primary">{formatRupees(cgstPaise)}</Text>
        </View>
      )}

      {sgstPaise > 0 && (
        <View className="flex-row justify-between py-1">
          <Text className="text-sm text-ink-secondary">SGST</Text>
          <Text className="text-sm font-medium text-ink-primary">{formatRupees(sgstPaise)}</Text>
        </View>
      )}

      {igstPaise > 0 && (
        <View className="flex-row justify-between py-1">
          <Text className="text-sm text-ink-secondary">IGST (Inter-state)</Text>
          <Text className="text-sm font-medium text-ink-primary">{formatRupees(igstPaise)}</Text>
        </View>
      )}

      {/* Grand total highlight bar */}
      <View className="flex-row justify-between pt-2 mt-2 border-t border-slate-200 items-center">
        <Text className="text-base font-bold text-ink-primary">Grand Total</Text>
        <Text className="text-xl font-bold text-brand-600">{formatRupees(grandTotalPaise)}</Text>
      </View>
    </View>
  );
};