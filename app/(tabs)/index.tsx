import { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { getAllProducts } from '../../src/database/products';
import { addParty, getAllParties } from '../../src/database/parties';
import { createSale } from '../../src/database/transactions';
import { calculateTaxSplit } from '../../src/utils/tax';

type CartLine = {
  productId: string;
  name: string;
  unitPriceInPaise: number;
  taxRatePercent: number;
  quantity: number;
};

export default function BillingScreen() {
  // Which customer this bill is for. null = walk-in/cash sale (allowed per SRS FR 1.1 fix)
  const [partyPhone, setPartyPhone] = useState('');
  const [partyName, setPartyName] = useState('');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);

  // The running list of items added to this bill
  const [cart, setCart] = useState<CartLine[]>([]);

  const products = getAllProducts() as any[];

  // Adds a product to the cart, or increases quantity if it's already there
  function addToCart(product: any) {
    setCart((prev) => {
      const existing = prev.find((line) => line.productId === product.id);
      if (existing) {
        return prev.map((line) =>
          line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unitPriceInPaise: product.sale_price,
          taxRatePercent: product.tax_rate,
          quantity: 1,
        },
      ];
    });
  }

  // Calculates the bill's running total live, using the same tax logic as the database layer
  // Assumes same-state (CGST+SGST) for now — place-of-supply override comes in a later phase
  function calculateCartTotal() {
    let subtotal = 0;
    let totalTax = 0;
    for (const line of cart) {
      const lineSubtotal = line.unitPriceInPaise * line.quantity;
      const { totalTax: lineTax } = calculateTaxSplit(lineSubtotal, line.taxRatePercent, '24', '24');
      subtotal += lineSubtotal;
      totalTax += lineTax;
    }
    return { subtotal, totalTax, grandTotal: subtotal + totalTax };
  }

  function handleSaveBill() {
    if (cart.length === 0) {
      Alert.alert('Empty bill', 'Add at least one item before saving.');
      return;
    }

    // Resolve the party: use existing selection, or create a new one from typed name/phone,
    // or leave null for a walk-in cash sale with no customer record
    let partyId = selectedPartyId;
    if (!partyId && partyName.trim()) {
      partyId = addParty(partyName.trim(), partyPhone.trim() || null);
    }

    createSale(
      partyId,
      cart.map((line) => ({
        productId: line.productId,
        quantity: line.quantity,
        unitPriceInPaise: line.unitPriceInPaise,
        taxRatePercent: line.taxRatePercent,
      }))
    );

    Alert.alert('Bill saved', 'The sale has been recorded.');
    setCart([]);
    setPartyPhone('');
    setPartyName('');
    setSelectedPartyId(null);
  }

  const { subtotal, totalTax, grandTotal } = calculateCartTotal();

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>New Bill</Text>

      {/* Customer intake — phone-first per FR 1.1, but not required (cash sale allowed) */}
      <TextInput
        style={styles.input}
        placeholder="Customer phone (optional)"
        placeholderTextColor="#888"
        keyboardType="numeric"
        value={partyPhone}
        onChangeText={setPartyPhone}
      />
      <TextInput
        style={styles.input}
        placeholder="Customer name (optional)"
        placeholderTextColor="#888"
        value={partyName}
        onChangeText={setPartyName}
      />

      <Text style={styles.subheading}>Tap a product to add it</Text>
      <FlatList
        horizontal
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.productChip} onPress={() => addToCart(item)}>
            <Text style={styles.productChipText}>{item.name}</Text>
            <Text style={styles.productChipPrice}>₹{(item.sale_price / 100).toFixed(2)}</Text>
          </TouchableOpacity>
        )}
      />

      <Text style={styles.subheading}>Cart</Text>
      <FlatList
        data={cart}
        keyExtractor={(item) => item.productId}
        renderItem={({ item }) => (
          <View style={styles.cartRow}>
            <Text style={styles.cartRowText}>
              {item.name} × {item.quantity}
            </Text>
            <Text style={styles.cartRowText}>
              ₹{((item.unitPriceInPaise * item.quantity) / 100).toFixed(2)}
            </Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No items yet</Text>}
      />

      <View style={styles.totalsBox}>
        <Text>Subtotal: ₹{(subtotal / 100).toFixed(2)}</Text>
        <Text>Tax: ₹{(totalTax / 100).toFixed(2)}</Text>
        <Text style={styles.grandTotal}>Total: ₹{(grandTotal / 100).toFixed(2)}</Text>
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={handleSaveBill}>
        <Text style={styles.saveButtonText}>Save Bill</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 60, backgroundColor: '#fff' },
  heading: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color:'#000' },
  subheading: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8,color:'#000' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 8 },
  productChip: { backgroundColor: '#eef', padding: 14, borderRadius: 8, marginRight: 8, minWidth: 100, minHeight: 48 },
  productChipText: { fontWeight: '600' },
  productChipPrice: { color: '#555' },
  cartRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  cartRowText: { fontSize: 15 },
  emptyText: { color: '#888', fontStyle: 'italic' },
  totalsBox: { marginTop: 16, padding: 12, backgroundColor: '#f5f5f5', borderRadius: 8 },
  grandTotal: { fontWeight: 'bold', fontSize: 18, marginTop: 4 },
  saveButton: { backgroundColor: '#2a7', padding: 16, borderRadius: 8, marginTop: 16, alignItems: 'center' },
  saveButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});