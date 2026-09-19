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
  serialNumber?: string | null;
  warrantyPeriod?: string | null;
}

interface LineItemRowProps {
  item: InvoiceDraftItem;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
  onUpdateSerial: (serial: string | null, warranty: string | null) => void;
}

export const LineItemRow: React.FC<LineItemRowProps> = ({
  item,
  onIncrement,
  onDecrement,
  onRemove,
  onUpdateSerial,
}) => {
  return (
    <View className="bg-white p-3.5 mb-2.5 rounded-2xl border border-slate-200/80 shadow-xs">
      <View className="flex-row justify-between items-start">
        <View className="flex-1 min-w-0 pr-2">
          <Text className="text-sm font-bold text-slate-900" numberOfLines={2}>{item.name}</Text>
          <Text className="text-xs text-slate-500 font-medium mt-0.5" numberOfLines={1}>
            HSN: {item.hsnSacCode} • GST: {item.taxRate}%
          </Text>

          {/* Serial & Warranty Picker */}
          <SerialWarrantyPicker
            productName={item.name}
            initialSerial={item.serialNumber}
            initialWarranty={item.warrantyPeriod}
            onApply={onUpdateSerial}
          />
        </View>

        <TouchableOpacity
          onPress={onRemove}
          activeOpacity={0.7}
          className="p-1.5 bg-rose-50 rounded-lg ml-1 shrink-0"
        >
          <Ionicons name="trash-outline" size={16} color="#e11d48" />
        </TouchableOpacity>
      </View>

      <View className="flex-row justify-between items-center mt-3 pt-2.5 border-t border-slate-100">
        <View className="flex-row items-center border border-slate-200/90 rounded-xl overflow-hidden bg-slate-50 shrink-0">
          <TouchableOpacity
            onPress={onDecrement}
            activeOpacity={0.7}
            className="w-8 h-8 items-center justify-center bg-white active:bg-slate-100 border-r border-slate-200"
          >
            <Ionicons name="remove" size={16} color="#0f172a" />
          </TouchableOpacity>
          <Text className="w-9 text-center font-bold text-sm text-slate-900">
            {item.quantity}
          </Text>
          <TouchableOpacity
            onPress={onIncrement}
            activeOpacity={0.7}
            className="w-8 h-8 items-center justify-center bg-white active:bg-slate-100 border-l border-slate-200"
          >
            <Ionicons name="add" size={16} color="#0f172a" />
          </TouchableOpacity>
        </View>

        <View className="items-end shrink-1 min-w-0 ml-2">
          <Text
            className="text-sm font-black text-slate-900"
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatRupees(item.totalPaise)}
          </Text>
          <Text className="text-[11px] text-slate-400 font-medium" numberOfLines={1}>
            @{formatRupees(item.unitPricePaise)}/unit
          </Text>
        </View>
      </View>
    </View>
  );
};