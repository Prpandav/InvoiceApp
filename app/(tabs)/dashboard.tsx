import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { BarChart } from 'react-native-gifted-charts';
import { getTodaysSalesTotal, getTotalUdharToCollect, getLast7DaysRevenue } from '../../src/database/analytics';

export default function DashboardScreen() {
  const [todaySales, setTodaySales] = useState(0);
  const [udharToCollect, setUdharToCollect] = useState(0);
  const [chartData, setChartData] = useState<any[]>([]);

  // useFocusEffect (not useEffect) — re-runs every time you SWITCH to this tab,
  // so a sale you just made on the Billing tab shows up here immediately
  useFocusEffect(
    useCallback(() => {
      setTodaySales(getTodaysSalesTotal());
      setUdharToCollect(getTotalUdharToCollect());
      const rows = getLast7DaysRevenue();
      setChartData(rows.map((r) => ({ value: r.total / 100, label: r.day.slice(5) })));
    }, [])
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingTop: 60, padding: 16 }}>
      <Text style={styles.heading}>Dashboard</Text>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Today's Sales</Text>
        <Text style={styles.cardValue}>₹{(todaySales / 100).toFixed(2)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Udhar to Collect</Text>
        <Text style={styles.cardValue}>₹{(udharToCollect / 100).toFixed(2)}</Text>
      </View>
      <Text style={styles.subheading}>Last 7 Days Revenue</Text>
      {chartData.length > 0 ? (
        <BarChart data={chartData} barWidth={22} spacing={20} roundedTop noOfSections={4} />
      ) : (
        <Text style={styles.emptyText}>No sales yet</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  heading: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color: '#000' },
  subheading: { fontSize: 16, fontWeight: '600', marginTop: 24, marginBottom: 12, color:'#000' },
  card: { backgroundColor: '#f5f5f5', padding: 16, borderRadius: 8, marginBottom: 12 },
  cardLabel: { color: '#666' },
  cardValue: { fontSize: 22, fontWeight: 'bold', marginTop: 4 },
  emptyText: { color: '#888', fontStyle: 'italic' },
});