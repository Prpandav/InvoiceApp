import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, Alert, Modal, ScrollView } from 'react-native';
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

  // Edit Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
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
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            try {
              productDao.delete(product.id);
              Alert.alert('Deleted', 'Product removed from inventory.');
              navigation.goBack();
            } catch (err) {
              console.error(err);
              Alert.alert('Error', 'Failed to delete product.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Header */}
      <View className="p-5 border-b border-slate-200 bg-white flex-row items-center justify-between">
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => navigation.goBack()} className="mr-4">
            <Ionicons name="arrow-back" size={24} color="#0f172a" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-ink-primary">Item Details</Text>
        </View>
        <View className="flex-row">
          <TouchableOpacity
            onPress={() => setEditModalVisible(true)}
            className="p-2 mr-1 bg-slate-100 rounded-lg"
          >
            <Ionicons name="pencil" size={18} color="#2563eb" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleDelete}
            className="p-2 bg-rose-50 rounded-lg"
          >
            <Ionicons name="trash-outline" size={18} color="#e11d48" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm mb-4">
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

        <TouchableOpacity
          onPress={() => setEditModalVisible(true)}
          className="bg-brand-600 p-4 rounded-xl items-center mb-3"
        >
          <Text className="font-bold text-white uppercase text-xs">Edit Product & Adjust Stock</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit Product Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white p-5 rounded-t-3xl max-h-[85%]">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-ink-primary">Edit Product</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView>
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

              <View className="mt-4 pb-6">
                <Button title="Save Product Changes" onPress={handleUpdate} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};