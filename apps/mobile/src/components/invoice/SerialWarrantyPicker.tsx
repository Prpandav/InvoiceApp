import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '../common/Input';
import { Button } from '../common/Button';

interface SerialWarrantyPickerProps {
  productName: string;
  initialSerial?: string | null;
  initialWarranty?: string | null;
  onApply: (serial: string | null, warranty: string | null) => void;
}

const WARRANTY_OPTIONS = ['No Warranty', '3 Months', '6 Months', '1 Year', '2 Years', '3 Years'];

export const SerialWarrantyPicker: React.FC<SerialWarrantyPickerProps> = ({
  productName,
  initialSerial,
  initialWarranty,
  onApply,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [serial, setSerial] = useState(initialSerial || '');
  const [warranty, setWarranty] = useState(initialWarranty || '1 Year');

  // Submit serial and warranty selections
  const handleSave = () => {
    onApply(serial.trim() || null, warranty === 'No Warranty' ? null : warranty);
    setModalVisible(false);
  };

  return (
    <View>
      {/* Trigger Button Row */}
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        className="flex-row items-center bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg self-start mt-2 max-w-full"
      >
        <Ionicons name="barcode-outline" size={14} color="#2563eb" />
        <Text className="text-xs font-semibold text-brand-700 ml-1.5 flex-1 shrink-1" numberOfLines={1}>
          {serial ? `Serial: ${serial} (${warranty})` : '+ Add Serial / Warranty'}
        </Text>
      </TouchableOpacity>

      {/* Configuration Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white p-5 rounded-t-3xl shadow-lg">
            <View className="flex-row justify-between items-center mb-4">
              <View>
                <Text className="text-base font-bold text-ink-primary">Warranty & Tracking</Text>
                <Text className="text-xs text-ink-secondary">{productName}</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* Serial Number Input */}
            <Input
              label="Serial / IMEI Number"
              placeholder="e.g. SN-88239012"
              value={serial}
              onChangeText={setSerial}
              autoCapitalize="characters"
            />

            {/* Warranty Period Selector */}
            <Text className="text-xs font-bold text-ink-secondary uppercase mb-2">Warranty Period</Text>
            <View className="flex-row flex-wrap mb-4">
              {WARRANTY_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  onPress={() => setWarranty(opt)}
                  className={`mr-2 mb-2 px-3 py-1.5 rounded-lg border ${
                    warranty === opt ? 'bg-brand-600 border-brand-600' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <Text className={`text-xs font-bold ${warranty === opt ? 'text-white' : 'text-ink-primary'}`}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Button title="Apply to Item" onPress={handleSave} />
          </View>
        </View>
      </Modal>
    </View>
  );
};