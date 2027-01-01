import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const loadProducts = useCallback(() => {
    if (activeBusiness?.id) {
      const data = productDao.getAll(activeBusiness.id);
      setProducts(data);
    }
  }, [activeBusiness]);

  useFocusEffect(loadProducts);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stockQuantity <= p.lowStockThreshold).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.hsnSacCode.toLowerCase().includes(q) ||
        Boolean(p.barcode && p.barcode.toLowerCase().includes(q));

      const matchesStock = !lowStockOnly || p.stockQuantity <= p.lowStockThreshold;

      return matchesSearch && matchesStock;
    });
  }, [products, searchQuery, lowStockOnly]);

  const renderItem = ({ item }: { item: Product }) => {
    const isLowStock = item.stockQuantity <= item.lowStockThreshold;
    const isOutOfStock = item.stockQuantity <= 0;

    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
        activeOpacity={0.75}
        className="bg-white p-3.5 mb-2.5 rounded-2xl border border-slate-200/80 shadow-xs"
      >
        <View className="flex-row justify-between items-start mb-2">
          <View className="flex-1 min-w-0 pr-2">
            <Text className="text-sm font-bold text-slate-900" numberOfLines={1}>
              {item.name}
            </Text>
            <Text className="text-xs text-slate-500 font-medium mt-0.5" numberOfLines={1}>
              HSN: {item.hsnSacCode} • GST: {item.taxRate}%
            </Text>
          </View>
          <Text className="text-base font-black text-slate-900 shrink-0 ml-2" numberOfLines={1}>
            {formatRupees(item.salePrice)}
          </Text>
        </View>

        {/* Stock Status Bar */}
        <View className="mt-1 pt-2 border-t border-slate-100 flex-row justify-between items-center">
          <View className="flex-row items-center flex-1 min-w-0 mr-2">
            <View
              className={`w-2 h-2 rounded-full mr-1.5 shrink-0 ${
                isOutOfStock ? 'bg-rose-500' : isLowStock ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <Text className="text-xs font-semibold text-slate-500" numberOfLines={1}>
              {isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock Warning' : 'In Stock'}
            </Text>
          </View>

          <View
            className={`px-2.5 py-1 rounded-full shrink-0 ${
              isOutOfStock
                ? 'bg-rose-50'
                : isLowStock
                ? 'bg-amber-50'
                : 'bg-emerald-50'
            }`}
          >
            <Text
              className={`text-xs font-black ${
                isOutOfStock
                  ? 'text-rose-700'
                  : isLowStock
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {item.stockQuantity} {item.unitOfMeasure}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      {/* Header */}
      <View className="border-b border-slate-200/70 bg-white shadow-xs">
        <View className="w-full max-w-6xl mx-auto px-5 py-3.5 flex-row justify-between items-center">
          <View className="flex-1 min-w-0 mr-2">
            <Text className="text-xl font-black text-slate-900 tracking-tight" numberOfLines={1}>Inventory</Text>
            <Text className="text-xs text-slate-500 font-medium mt-0.5" numberOfLines={1}>
              {products.length} Products • {lowStockCount} Low on Stock
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            activeOpacity={0.85}
            className="bg-brand-600 active:bg-brand-700 px-3.5 py-2.5 rounded-xl flex-row items-center shadow-sm shrink-0"
          >
            <Ionicons name="add" size={17} color="#fff" />
            <Text className="text-white font-bold text-xs ml-1 tracking-wide">ADD ITEM</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas items-center">
        <View className="w-full max-w-6xl mx-auto flex-1">
          {/* Controls Bar (Filter + Search) */}
          <View className="px-4 pt-3 flex-col md:flex-row md:items-center md:justify-between gap-2.5">
            {/* Filter Row: All vs Low Stock */}
            <View className="flex-row">
              <TouchableOpacity
                onPress={() => setLowStockOnly(false)}
                activeOpacity={0.8}
                className={`px-4 py-2 rounded-xl mr-2 border ${
                  !lowStockOnly
                    ? 'bg-slate-900 border-slate-900 shadow-xs'
                    : 'bg-white border-slate-200'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    !lowStockOnly ? 'text-white' : 'text-slate-600'
                  }`}
                >
                  All Items ({products.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setLowStockOnly(true)}
                activeOpacity={0.8}
                className={`px-4 py-2 rounded-xl border flex-row items-center ${
                  lowStockOnly
                    ? 'bg-amber-500 border-amber-500 shadow-xs'
                    : 'bg-white border-slate-200'
                }`}
              >
                <Ionicons
                  name="warning"
                  size={13}
                  color={lowStockOnly ? '#fff' : '#D97706'}
                />
                <Text
                  className={`text-xs font-bold ml-1.5 ${
                    lowStockOnly ? 'text-white' : 'text-slate-700'
                  }`}
                >
                  Low Stock ({lowStockCount})
                </Text>
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View className="flex-1 md:max-w-sm">
              <View className="flex-row items-center bg-white border border-slate-200/80 rounded-xl px-3 h-10 shadow-xs">
                <Ionicons name="search" size={16} color="#94A3B8" />
                <TextInput
                  placeholder="Search items by name, barcode, or HSN..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  className="flex-1 ml-2 text-sm text-slate-900 font-medium"
                  placeholderTextColor="#94A3B8"
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>

          <FlatList
            data={filteredProducts}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 14, paddingBottom: 100 }}
            ListEmptyComponent={
              <View className="p-12 items-center bg-white rounded-3xl mx-4 mt-4 border border-dashed border-slate-200">
                <View className="w-12 h-12 rounded-2xl bg-blue-50 items-center justify-center mb-2">
                  <Ionicons name="cube-outline" size={24} color="#2563eb" />
                </View>
                <Text className="text-sm font-bold text-slate-800">No Products Found</Text>
                <Text className="text-xs text-slate-400 text-center mt-1">
                  Tap "ADD ITEM" to register products into stock.
                </Text>
              </View>
            }
          />
        </View>
      </View>

      <Modal visible={isModalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <ProductForm
          onClose={() => setModalVisible(false)}
          onSuccess={() => {
            setModalVisible(false);
            loadProducts();
          }}
        />
      </Modal>
    </SafeAreaView>
  );
};