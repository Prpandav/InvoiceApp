import { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getAllTransactions } from '../../src/database/transactions';
import { generateAndShareInvoice } from '../../src/pdf/generateInvoicePdf';

type FilterType = 'ALL' | 'UNPAID' | 'SALE';

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [filter, setFilter] = useState<FilterType>('ALL');

  useFocusEffect(useCallback(() => { setTransactions(getAllTransactions() as any[]); }, []));

  const filtered = transactions.filter((t) => {
    if (filter === 'ALL') return true;
    if (filter === 'UNPAID') return t.status !== 'PAID';
    if (filter === 'SALE') return t.transaction_type === 'SALE';
    return true;
  });

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Transactions</Text>
      <View style={styles.filterRow}>
        {(['ALL', 'UNPAID', 'SALE'] as FilterType[]).map((f) => (
          <TouchableOpacity key={f} style={[styles.filterChip, filter === f && styles.filterChipActive]} onPress={() => setFilter(f)}>
            <Text style={filter === f ? styles.filterTextActive : styles.filterText}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.row}
            onPress={async () => {
              try {
                await generateAndShareInvoice(item.id);
              } catch (error) {
                Alert.alert('Error', 'Could not generate the invoice PDF.');
                console.log(error);
              }
            }}
          >
            <View>
              <Text style={styles.rowTitle}>{item.party_name ?? 'Cash Sale'}</Text>
              <Text style={styles.rowSub}>{item.transaction_type} · {item.status}</Text>
            </View>
            <Text style={styles.rowAmount}>₹{(item.grand_total / 100).toFixed(2)}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No transactions yet</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 60, backgroundColor: '#fff' },
  heading: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color:'#000' },
  filterRow: { flexDirection: 'row', marginBottom: 16 },
  filterChip: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, backgroundColor: '#eee', marginRight: 8, minHeight: 44 },
  filterChipActive: { backgroundColor: '#2a7' },
  filterText: { color: '#333' },
  filterTextActive: { color: 'white', fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  rowTitle: { fontWeight: '600', fontSize: 15 },
  rowSub: { color: '#888', fontSize: 12, marginTop: 2 },
  rowAmount: { fontWeight: 'bold', fontSize: 15 },
  emptyText: { color: '#888', fontStyle: 'italic', marginTop: 20 },
});