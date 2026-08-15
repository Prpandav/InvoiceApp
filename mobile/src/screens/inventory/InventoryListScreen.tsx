import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, FlatList, TouchableOpacity, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../../types/models';
import { productDao } from '../../database/dao/productDao';
import { useAuth } from '../../hooks/useAuth';
import { formatRupees } from '../../utils/currency';
import { ProductForm } from '../../components/forms/ProductForm';

export const InventoryListScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalVisible, setModalVisible] = useState(false);

  const loadProducts = useCallback(() => {
    if (activeBusiness?.id) {
      const data = productDao.getAll(activeBusiness.id);
      setProducts(data);
    }
  }, [activeBusiness]);

  useFocusEffect(loadProducts);

  const renderItem = ({ item }: { item: Product }) => {
    const isLowStock = item.stockQuantity <= item.lowStockThreshold;

    return (
      <TouchableOpacity 
        onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
        className="bg-white p-4 mb-2 rounded-xl border border-slate-200 active:bg-slate-50"
      >
        <View className="flex-row justify-between items-start mb-2">
          <View className="flex-1 pr-2">
            <Text className="text-base font-bold text-ink-primary">{item.name}</Text>
            <Text className="text-xs text-ink-secondary mt-0.5">HSN: {item.hsnSacCode} | Tax: {item.taxRate}%</Text>
          </View>
          <Text className="text-base font-bold text-brand-600">
            {formatRupees(item.salePrice)}
          </Text>
        </View>
        
        <View className="flex-row justify-between items-center mt-2 pt-2 border-t border-slate-100">
          <Text className="text-xs font-semibold text-ink-secondary">Current Stock:</Text>
          <Text className={`text-sm font-bold ${isLowStock ? 'text-danger' : 'text-success'}`}>
            {item.stockQuantity} {item.unitOfMeasure}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      <View className="p-5 border-b border-slate-200 bg-white flex-row justify-between items-center">
        <View>
          <Text className="text-xl font-bold text-ink-primary">Inventory</Text>
          <Text className="text-xs text-ink-secondary">{products.length} Items</Text>
        </View>
        <TouchableOpacity onPress={() => setModalVisible(true)} className="bg-brand-600 p-2.5 rounded-full">
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text className="text-center text-ink-secondary mt-10">Inventory is empty. Add a product!</Text>}
      />

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <ProductForm 
          onClose={() => setModalVisible(false)} 
          onSuccess={() => { setModalVisible(false); loadProducts(); }} 
        />
      </Modal>
    </SafeAreaView>
  );
};