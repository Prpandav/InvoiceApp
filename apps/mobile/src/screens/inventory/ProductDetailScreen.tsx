import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, Alert, Modal, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../../types/models';
import { productDao } from '../../database/dao/productDao';
import { formatRupees, parseRupeesToPaise } from '../../utils/currency';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';

export const ProductDetailScreen = ({ route, navigation }: any) => {
  const { productId } = route.params;
  const [product, setProduct] = useState<Product | null>(null);

  // Modal States
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editHsn, setEditHsn] = useState('');
  const [editSalePrice, setEditSalePrice] = useState('');
  const [editPurchasePrice, setEditPurchasePrice] = useState('');
  const [editTaxRate, setEditTaxRate] = useState('');
  const [editStock, setEditStock] = useState('');

  const loadProduct = useCallback(() => {
    const data = productDao.getById(productId);
    setProduct(data);
    if (data) {
      setEditName(data.name);
      setEditHsn(data.hsnSacCode);
      setEditSalePrice((data.salePrice / 100).toString());
      setEditPurchasePrice((data.purchasePrice / 100).toString());
      setEditTaxRate(data.taxRate.toString());
      setEditStock(data.stockQuantity.toString());
    }
  }, [productId]);

  useFocusEffect(loadProduct);

  if (!product) return null;

  const isLowStock = product.stockQuantity <= product.lowStockThreshold;
  const profitMargin =
    product.salePrice > 0 && product.purchasePrice > 0
      ? Math.round(((product.salePrice - product.purchasePrice) / product.salePrice) * 100)
      : null;

  const handleUpdate = () => {
    if (!editName.trim() || !editHsn.trim() || !editSalePrice.trim()) {
      Alert.alert('Required', 'Item name, HSN, and sale price are required.');
      return;
    }

    try {
      productDao.update({
        ...product,
        name: editName.trim(),
        hsnSacCode: editHsn.trim(),
        salePrice: parseRupeesToPaise(editSalePrice),
        purchasePrice: parseRupeesToPaise(editPurchasePrice || '0'),
        taxRate: parseFloat(editTaxRate) || 0,
        stockQuantity: parseFloat(editStock) || 0,
      });

      setEditModalVisible(false);
      loadProduct();
      Alert.alert('Updated', 'Product details saved successfully.');
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to update product.');
    }
  };

  const handleDelete = () => {
    setDeleteConfirmVisible(true);
  };

  const confirmDelete = () => {
    try {
      productDao.delete(product.id);
      setDeleteConfirmVisible(false);
      navigation.goBack();
    } catch (err) {
      console.error(err);
      if (Platform.OS === 'web') {
        window.alert('Failed to delete product.');
      } else {
        Alert.alert('Error', 'Failed to delete product.');
      }
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
      {/* Header */}
      <View className="border-b border-slate-200/70 bg-white shadow-xs">
        <View className="w-full max-w-3xl mx-auto px-4 py-3.5 flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 min-w-0 mr-2">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
              className="p-1.5 bg-slate-100 rounded-xl mr-2.5 shrink-0"
            >
              <Ionicons name="arrow-back" size={20} color="#0f172a" />
            </TouchableOpacity>
            <Text className="text-base font-black text-slate-900 tracking-tight flex-1" numberOfLines={1}>
              Item Details
            </Text>
          </View>

          <View className="flex-row items-center shrink-0">
            <TouchableOpacity
              onPress={() => setEditModalVisible(true)}
              activeOpacity={0.7}
              className="p-2 bg-slate-100 rounded-xl mr-2"
            >
              <Ionicons name="pencil" size={17} color="#2563eb" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDelete}
              activeOpacity={0.7}
              className="p-2 bg-rose-50 rounded-xl"
            >
              <Ionicons name="trash-outline" size={17} color="#e11d48" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas items-center">
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40, width: '100%', alignItems: 'center' }}
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-3xl mx-auto">
            {/* Main Product Card */}
            <View className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs mb-4">
              <Text className="text-xl font-black text-slate-900 mb-1">{product.name}</Text>
              <Text className="text-xs text-slate-500 font-medium mb-4" numberOfLines={1}>
                HSN: {product.hsnSacCode} • GST: {product.taxRate}%
              </Text>

              {/* Pricing Grid */}
              <View className="flex-row justify-between mb-4 gap-2">
                <View className="flex-1 min-w-0 bg-blue-50/70 p-3.5 rounded-2xl border border-blue-100">
                  <Text className="text-[10px] font-bold text-blue-700 uppercase tracking-wider" numberOfLines={1}>
                    Sale Price
                  </Text>
                  <Text
                    className="text-xl font-black text-blue-900 mt-0.5"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatRupees(product.salePrice)}
                  </Text>
                </View>

                <View className="flex-1 min-w-0 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
                  <Text className="text-[10px] font-bold text-slate-500 uppercase tracking-wider" numberOfLines={1}>
                    Purchase Price
                  </Text>
                  <Text
                    className="text-xl font-bold text-slate-800 mt-0.5"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatRupees(product.purchasePrice)}
                  </Text>
                </View>
              </View>

              {profitMargin !== null && (
                <View className="bg-emerald-50 border border-emerald-200/80 p-3 rounded-xl flex-row justify-between items-center mb-4">
                  <Text className="text-xs font-bold text-emerald-800 flex-1 min-w-0 mr-2" numberOfLines={1}>
                    Estimated Gross Margin
                  </Text>
                  <Text className="text-xs font-black text-emerald-700 shrink-0">~{profitMargin}% profit</Text>
                </View>
              )}

              {/* Stock Availability */}
              <View className="pt-3 border-t border-slate-100 flex-row justify-between items-center">
                <View className="flex-1 min-w-0 mr-2">
                  <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider" numberOfLines={1}>
                    Available Stock
                  </Text>
                  <Text className="text-xs text-slate-500 mt-0.5" numberOfLines={1}>
                    Threshold: {product.lowStockThreshold} {product.unitOfMeasure}
                  </Text>
                </View>
                <View className={`px-3 py-1.5 rounded-xl shrink-0 ${isLowStock ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                  <Text
                    className={`text-base font-black ${isLowStock ? 'text-amber-700' : 'text-emerald-700'}`}
                    numberOfLines={1}
                  >
                    {product.stockQuantity} {product.unitOfMeasure}
                  </Text>
                </View>
              </View>
            </View>

            {/* Edit Button */}
            <Button
              title="Edit Details & Adjust Stock"
              variant="secondary"
              icon={<Ionicons name="create-outline" size={18} color="#0F172A" />}
              onPress={() => setEditModalVisible(true)}
            />
          </View>
        </ScrollView>
      </View>

      {/* Edit Product Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent onRequestClose={() => setEditModalVisible(false)}>
        <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-6">
          <View
            className="bg-white p-5 md:p-6 rounded-t-3xl md:rounded-3xl w-full md:max-w-lg shadow-2xl overflow-hidden flex-col"
            style={{ height: '85%', maxHeight: 720 }}
          >
            <View className="flex-row justify-between items-center mb-4" style={{ flexShrink: 0 }}>
              <Text className="text-lg font-black text-slate-900 tracking-tight">Edit Product</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)} className="p-1">
                <Ionicons name="close-circle" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView className="flex-1" style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              <Input label="Item Name *" value={editName} onChangeText={setEditName} />
              <View className="flex-row justify-between">
                <View className="flex-1 mr-2">
                  <Input label="HSN/SAC Code *" value={editHsn} onChangeText={setEditHsn} keyboardType="number-pad" />
                </View>
                <View className="flex-1 ml-2">
                  <Input label="Tax Rate (%)" value={editTaxRate} onChangeText={setEditTaxRate} keyboardType="numeric" />
                </View>
              </View>

              <Input label="Sale Price (₹) *" value={editSalePrice} onChangeText={setEditSalePrice} keyboardType="numeric" />
              <Input label="Purchase Price (₹)" value={editPurchasePrice} onChangeText={setEditPurchasePrice} keyboardType="numeric" />
              <Input label="Current Stock Quantity" value={editStock} onChangeText={setEditStock} keyboardType="numeric" />

              <View className="mt-2 pb-6">
                <Button title="Save Product Changes" onPress={handleUpdate} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      {/* Delete Confirmation Modal */}
      <Modal visible={deleteConfirmVisible} animationType="fade" transparent onRequestClose={() => setDeleteConfirmVisible(false)}>
        <View className="flex-1 justify-center items-center bg-black/60 p-4">
          <View className="bg-white p-6 rounded-3xl w-full max-w-sm shadow-2xl items-center">
            <View className="w-12 h-12 rounded-2xl bg-rose-100 items-center justify-center mb-3">
              <Ionicons name="trash" size={24} color="#e11d48" />
            </View>
            <Text className="text-lg font-black text-slate-900 text-center mb-1">
              Delete Item?
            </Text>
            <Text className="text-xs text-slate-500 text-center mb-6 leading-relaxed">
              Are you sure you want to delete <Text className="font-bold text-slate-800">"{product.name}"</Text>? This product will be permanently removed from your inventory.
            </Text>
            <View className="flex-row w-full justify-between items-center">
              <View className="flex-1 mr-2">
                <Button
                  title="Cancel"
                  variant="secondary"
                  onPress={() => setDeleteConfirmVisible(false)}
                />
              </View>
              <View className="flex-1 ml-2">
                <Button
                  title="Delete"
                  variant="danger"
                  onPress={confirmDelete}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};