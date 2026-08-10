import { useState, useCallback } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { addProduct, getAllProducts } from '../../src/database/products';

const LOW_STOCK_THRESHOLD = 5;

export default function InventoryScreen() {
  const [products, setProducts] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [taxRate, setTaxRate] = useState('');

  useFocusEffect(useCallback(() => { setProducts(getAllProducts() as any[]); }, []));

  function handleAddProduct() {
    if (!name.trim() || !price.trim()) {
      Alert.alert('Missing info', 'Enter at least a name and price.');
      return;
    }
    addProduct(name.trim(), parseFloat(price), parseFloat(taxRate) || 0);
    setProducts(getAllProducts() as any[]);
    setName(''); setPrice(''); setTaxRate('');
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Inventory</Text>
      <TextInput style={styles.input} placeholder="Product name" placeholderTextColor="#888" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Sale price (₹)" placeholderTextColor="#888" keyboardType="numeric" value={price} onChangeText={setPrice} />
      <TextInput style={styles.input} placeholder="Tax rate % (e.g. 18)" placeholderTextColor="#888" keyboardType="numeric" value={taxRate} onChangeText={setTaxRate} />
      <TouchableOpacity style={styles.addButton} onPress={handleAddProduct}>
        <Text style={styles.addButtonText}>Add Product</Text>
      </TouchableOpacity>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowTitle}>{item.name}</Text>
            <Text style={item.stock_quantity <= LOW_STOCK_THRESHOLD ? styles.stockLow : styles.stockOk}>
              Stock: {item.stock_quantity}
            </Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No products yet</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 60, backgroundColor: '#fff' },
  heading: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color:'#000' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 8 },
  addButton: { backgroundColor: '#2a7', padding: 14, borderRadius: 8, alignItems: 'center', marginBottom: 16, minHeight: 48 },
  addButtonText: { color: 'white', fontWeight: 'bold' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  rowTitle: { fontSize: 15 },
  stockOk: { color: '#2a7' },
  stockLow: { color: 'red', fontWeight: 'bold' },
  emptyText: { color: '#888', fontStyle: 'italic', marginTop: 20 },
});