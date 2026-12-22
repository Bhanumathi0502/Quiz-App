import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import apiClient from '../../src/api/client';

export default function MobileRetentionScreen() {
  const [dueItems, setDueItems] = useState<any[]>([]);
  const [mistakes, setMistakes] = useState<any[]>([]);

  useEffect(() => {
    apiClient.get('/retention/due').then((res) => setDueItems(res.data.dueItems || []));
    apiClient.get('/mistakes/practice').then((res) => setMistakes(res.data.mistakes || []));
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Retention Due ({dueItems.length})</Text>
      {dueItems.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.badge}>Day {item.intervalDay} Review</Text>
          <Text style={styles.prompt}>{item.question?.prompt}</Text>
        </View>
      ))}

      <Text style={styles.heading}>Mistake-to-Mastery ({mistakes.length})</Text>
      {mistakes.map((m) => (
        <View key={m.id} style={styles.card}>
          <Text style={styles.badge}>Streak: {m.consecutiveCorrect}/3</Text>
          <Text style={styles.prompt}>{m.question?.prompt}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  heading: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  badge: { fontSize: 12, fontWeight: '700', color: '#4F46E5', marginBottom: 4 },
  prompt: { fontSize: 14, color: '#0F172A' },
});
