import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../../types/models';
import { productDao } from '../../database/dao/productDao';
import { formatRupees } from '../../utils/currency';

export const ProductDetailScreen = ({ route, navigation }: any) => {
  const { productId } = route.params;
  const [product, setProduct] = useState<Product | null>(null);

  const loadProduct = useCallback(() => {
    const data = productDao.getById(productId);
    setProduct(data);
  }, [productId]);

  useFocusEffect(loadProduct);

  if (!product) return null;

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Header */}
      <View className="p-5 border-b border-slate-200 bg-white flex-row items-center">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="#0f172a" />
        </TouchableOpacity>
        <View>
          <Text className="text-xl font-bold text-ink-primary">Item Details</Text>
        </View>
      </View>

      <View className="p-5 m-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
        <Text className="text-2xl font-bold text-ink-primary mb-4">{product.name}</Text>
        
        <View className="flex-row justify-between mb-3 border-b border-slate-100 pb-3">
          <Text className="text-ink-secondary">Sale Price</Text>
          <Text className="font-bold text-brand-600 text-lg">{formatRupees(product.salePrice)}</Text>
        </View>

        <View className="flex-row justify-between mb-3 border-b border-slate-100 pb-3">
          <Text className="text-ink-secondary">Purchase Price</Text>
          <Text className="font-semibold text-ink-primary">{formatRupees(product.purchasePrice)}</Text>
        </View>

        <View className="flex-row justify-between mb-3 border-b border-slate-100 pb-3">
          <Text className="text-ink-secondary">Stock Available</Text>
          <Text className={`font-bold ${product.stockQuantity <= product.lowStockThreshold ? 'text-danger' : 'text-success'}`}>
            {product.stockQuantity} {product.unitOfMeasure}
          </Text>
        </View>

        <View className="flex-row justify-between mb-3 pb-1">
          <Text className="text-ink-secondary">HSN/SAC Code</Text>
          <Text className="font-medium text-ink-primary">{product.hsnSacCode}</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-ink-secondary">Tax Rate</Text>
          <Text className="font-medium text-ink-primary">{product.taxRate}% GST</Text>
        </View>
      </View>
    </SafeAreaView>
  );
};