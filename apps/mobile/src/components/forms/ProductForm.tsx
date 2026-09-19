import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { productDao } from '../../database/dao/productDao';
import { useAuth } from '../../hooks/useAuth';
import { parseRupeesToPaise } from '../../utils/currency';

interface ProductFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const ProductForm: React.FC<ProductFormProps> = ({ onClose, onSuccess }) => {
  const { activeBusiness } = useAuth();

  const [name, setName] = useState('');
  const [hsn, setHsn] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [taxRate, setTaxRate] = useState('18');
  const [stock, setStock] = useState('0');

  const handleSave = () => {
    if (!name.trim() || !hsn.trim() || !salePrice || !activeBusiness?.id) {
      Alert.alert('Required', 'Name, HSN, and Sale Price are required.');
      return;
    }

    try {
      productDao.create({
        businessId: activeBusiness.id,
        name: name.trim(),
        hsnSacCode: hsn.trim(),
        unitOfMeasure: 'PCS',
        salePrice: parseRupeesToPaise(salePrice),
        purchasePrice: parseRupeesToPaise(purchasePrice || '0'),
        taxRate: parseFloat(taxRate) || 0,
        stockQuantity: parseFloat(stock) || 0,
        lowStockThreshold: 5,
      });
      onSuccess();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to save product.');
    }
  };

  return (
    <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-6">
      <View
        className="w-full md:max-w-lg bg-surface-canvas rounded-t-3xl md:rounded-3xl overflow-hidden shadow-2xl flex-col"
        style={{ height: '85%', maxHeight: 720 }}
      >
        <View className="flex-row justify-between items-center p-5 bg-white border-b border-slate-200" style={{ flexShrink: 0 }}>
          <Text className="text-lg font-bold text-ink-primary flex-1 min-w-0 mr-2" numberOfLines={1}>
            Add Product
          </Text>
          <Button title="Close" variant="secondary" onPress={onClose} size="sm" />
        </View>
        <ScrollView
          className="flex-1"
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Input label="Item Name *" placeholder="e.g. Exide Battery 12V" value={name} onChangeText={setName} />
          <View className="flex-row justify-between gap-2">
            <View className="flex-1 min-w-0">
               <Input label="HSN/SAC Code *" placeholder="8507" value={hsn} onChangeText={setHsn} keyboardType="number-pad" />
            </View>
            <View className="flex-1 min-w-0">
               <Input label="Tax Rate (%)" placeholder="18" value={taxRate} onChangeText={setTaxRate} keyboardType="numeric" />
            </View>
          </View>

          <Input label="Sale Price (₹) *" placeholder="1500.00" value={salePrice} onChangeText={setSalePrice} keyboardType="numeric" />
          <Input label="Purchase Price (₹)" placeholder="1200.00" value={purchasePrice} onChangeText={setPurchasePrice} keyboardType="numeric" />
          <Input label="Opening Stock Qty" placeholder="10" value={stock} onChangeText={setStock} keyboardType="numeric" />

          <View className="mt-4 pb-10">
            <Button title="Save Product" onPress={handleSave} />
          </View>
        </ScrollView>
      </View>
    </View>
  );
};