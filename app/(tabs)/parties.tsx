import { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getAllParties, getPartyBalance, markOldestUnpaidAsPaid } from '../../src/database/parties';

export default function PartiesScreen() {
  const [parties, setParties] = useState<any[]>([]);

  const refresh = useCallback(() => {
    const all = getAllParties() as any[];
    setParties(all.map((p) => ({ ...p, liveBalance: getPartyBalance(p.id) })));
  }, []);

  useFocusEffect(refresh);

  function handleReceivePayment(partyId: string, partyName: string) {
    Alert.alert('Receive Payment', `Mark oldest unpaid bill for ${partyName} as paid?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: () => { markOldestUnpaidAsPaid(partyId); refresh(); } },
    ]);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Parties</Text>
      <FlatList
        data={parties}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View>
              <Text style={styles.rowTitle}>{item.name}</Text>
              <Text style={styles.rowSub}>{item.phone_number ?? 'No phone'}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={item.liveBalance > 0 ? styles.balanceDue : styles.balanceClear}>
                ₹{(item.liveBalance / 100).toFixed(2)}
              </Text>
              {item.liveBalance > 0 && (
                <TouchableOpacity onPress={() => handleReceivePayment(item.id, item.name)} style={{ paddingVertical: 8, paddingHorizontal: 4 }}>
                  <Text style={styles.receiveLink}>Receive Payment</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No parties yet — add one from the Billing tab</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 60, backgroundColor: '#fff' },
  heading: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color:'#000'    },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  rowTitle: { fontWeight: '600', fontSize: 15 },
  rowSub: { color: '#888', fontSize: 12, marginTop: 2 },
  balanceDue: { color: 'red', fontWeight: 'bold' },
  balanceClear: { color: '#2a7' },
  receiveLink: { color: '#06c', fontSize: 12, marginTop: 4 },
  emptyText: { color: '#888', fontStyle: 'italic', marginTop: 20 },
});