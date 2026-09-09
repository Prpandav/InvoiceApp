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
    <View className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs mb-4">
      <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
        Bill Summary
      </Text>

      <View className="flex-row justify-between items-center py-1.5 border-b border-slate-100">
        <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>
          Taxable Subtotal
        </Text>
        <Text className="text-sm font-bold text-slate-900 shrink-0">{formatRupees(subtotalPaise)}</Text>
      </View>

      {discountPaise > 0 && (
        <View className="flex-row justify-between items-center py-1.5 border-b border-slate-100">
          <Text className="text-sm font-medium text-rose-600 flex-1 min-w-0 mr-2" numberOfLines={1}>
            Discount
          </Text>
          <Text className="text-sm font-bold text-rose-600 shrink-0">-{formatRupees(discountPaise)}</Text>
        </View>
      )}

      {cgstPaise > 0 && (
        <View className="flex-row justify-between items-center py-1 border-b border-slate-100">
          <Text className="text-xs font-medium text-slate-500 flex-1 min-w-0 mr-2" numberOfLines={1}>
            CGST (Intra-state)
          </Text>
          <Text className="text-xs font-semibold text-slate-800 shrink-0">{formatRupees(cgstPaise)}</Text>
        </View>
      )}

      {sgstPaise > 0 && (
        <View className="flex-row justify-between items-center py-1 border-b border-slate-100">
          <Text className="text-xs font-medium text-slate-500 flex-1 min-w-0 mr-2" numberOfLines={1}>
            SGST (Intra-state)
          </Text>
          <Text className="text-xs font-semibold text-slate-800 shrink-0">{formatRupees(sgstPaise)}</Text>
        </View>
      )}

      {igstPaise > 0 && (
        <View className="flex-row justify-between items-center py-1 border-b border-slate-100">
          <Text className="text-xs font-medium text-slate-500 flex-1 min-w-0 mr-2" numberOfLines={1}>
            IGST (Inter-state)
          </Text>
          <Text className="text-xs font-semibold text-slate-800 shrink-0">{formatRupees(igstPaise)}</Text>
        </View>
      )}

      {/* Grand Total Bar */}
      <View className="flex-row justify-between pt-2.5 mt-1 items-center">
        <Text className="text-base font-black text-slate-900 flex-1 min-w-0 mr-2" numberOfLines={1}>
          Grand Total
        </Text>
        <Text
          className="text-2xl font-black text-slate-900 shrink-0"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatRupees(grandTotalPaise)}
        </Text>
      </View>
    </View>
  );
};