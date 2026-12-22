import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import apiClient from '../../src/api/client';

export default function AnalyticsTab() {
  const [data, setData] = useState<any>(null);
  const [simResult, setSimResult] = useState<any>(null);

  useEffect(() => {
    apiClient.get('/analytics/student/me').then((res) => setData(res.data));
  }, []);

  async function runWhatIf() {
    const gapIds = (data?.gaps || []).map((g: any) => g.conceptId);
    const res = await apiClient.post('/analytics/what-if', {
      targetConceptIds: gapIds,
      simulatedAccuracy: 90,
    });
    setSimResult(res.data);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Confidence-Accuracy Matrix</Text>
        <Text style={styles.row}>Mastered: {data?.confidenceMatrix?.mastered || 0}</Text>
        <Text style={styles.row}>Lucky Guess: {data?.confidenceMatrix?.lucky_guess || 0}</Text>
        <Text style={styles.row}>Misconception: {data?.confidenceMatrix?.misconception || 0}</Text>
        <Text style={styles.row}>Knowledge Gap: {data?.confidenceMatrix?.knowledge_gap || 0}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Knowledge Gaps ({data?.gaps?.length || 0})</Text>
        {(data?.gaps || []).map((g: any) => (
          <Text key={g.conceptId} style={styles.gapItem}>
            • {g.name}: {g.accuracy}% accuracy
          </Text>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>What-If Simulator (90% on Weak Topics)</Text>
        <Pressable style={styles.btn} onPress={runWhatIf}>
          <Text style={styles.btnText}>Run Simulation</Text>
        </Pressable>
        {simResult && (
          <Text style={styles.simText}>
            Current: {simResult.currentOverall}% → Projected: {simResult.projectedOverall}% (+{simResult.delta}%)
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  title: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  row: { fontSize: 14, color: '#334155' },
  gapItem: { fontSize: 14, color: '#B91C1C' },
  btn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  btnText: { color: '#FFFFFF', fontWeight: '600' },
  simText: { marginTop: 8, fontSize: 14, fontWeight: '700', color: '#059669' },
});
