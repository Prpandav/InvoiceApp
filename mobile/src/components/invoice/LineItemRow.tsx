import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatRupees } from '../../utils/currency';
import { SerialWarrantyPicker } from './SerialWarrantyPicker';

export interface InvoiceDraftItem {
  productId: string;
  name: string;
  hsnSacCode: string;
  unitPricePaise: number;
  quantity: number;
  taxRate: number;
  taxAmountPaise: number;
  totalPaise: number;
  serialNumber?: string | null; // Added
  warrantyPeriod?: string | null; // Added
}

interface LineItemRowProps {
  item: InvoiceDraftItem;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
  onUpdateSerial: (serial: string | null, warranty: string | null) => void; // Added
}

export const LineItemRow: React.FC<LineItemRowProps> = ({
  item,
  onIncrement,
  onDecrement,
  onRemove,
  onUpdateSerial,
}) => {
  return (
    <View className="bg-white p-3 mb-2 rounded-xl border border-slate-200 shadow-sm">
      <View className="flex-row justify-between items-start">
        <View className="flex-1 pr-2">
          <Text className="text-sm font-bold text-ink-primary">{item.name}</Text>
          <Text className="text-xs text-ink-secondary mt-0.5">
            HSN: {item.hsnSacCode} | Rate: {item.taxRate}%
          </Text>

          {/* Wired up Serial Warranty Picker */}
          <SerialWarrantyPicker 
            productName={item.name}
            initialSerial={item.serialNumber}
            initialWarranty={item.warrantyPeriod}
            onApply={onUpdateSerial}
          />
        </View>

        <TouchableOpacity onPress={onRemove} className="p-2">
          <Ionicons name="trash-outline" size={18} color="#dc2626" />
        </TouchableOpacity>
      </View>

      <View className="flex-row justify-between items-center mt-3 pt-2 border-t border-slate-100">
        <View className="flex-row items-center border border-slate-200 rounded-lg overflow-hidden bg-surface-canvas">
          <TouchableOpacity onPress={onDecrement} className="px-3 py-1 bg-slate-100">
            <Text className="font-bold text-base text-ink-primary">-</Text>
          </TouchableOpacity>
          <Text className="px-3 font-bold text-sm text-ink-primary">{item.quantity}</Text>
          <TouchableOpacity onPress={onIncrement} className="px-3 py-1 bg-slate-100">
            <Text className="font-bold text-base text-ink-primary">+</Text>
          </TouchableOpacity>
        </View>
        <View className="items-end">
          <Text className="text-sm font-bold text-brand-600">{formatRupees(item.totalPaise)}</Text>
          <Text className="text-xs text-ink-secondary">@{formatRupees(item.unitPricePaise)}/unit</Text>
        </View>
      </View>
    </View>
  );
};