import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import apiClient from '../../src/api/client';

export default function PassportTab() {
  const [passport, setPassport] = useState<any>(null);

  useEffect(() => {
    apiClient.get('/passport/me').then((res) => setPassport(res.data.passport));
  }, []);

  if (!passport) {
    return (
      <View style={styles.center}>
        <Text>Loading Learning Passport...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.name}>{passport.studentName}</Text>
        <Text style={styles.sub}>
          {passport.totalQuizzes} Quizzes • {passport.avgAccuracy}% Accuracy • {passport.xp} XP
        </Text>
        <Text style={styles.hash}>Hash: {passport.credentialHash}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Earned Badges ({passport.badges?.length || 0})</Text>
        {(passport.badges || []).map((b: any) => (
          <View key={b.badgeId} style={styles.badgeItem}>
            <Text style={styles.badgeTitle}>{b.title}</Text>
            <Text style={styles.badgeDesc}>{b.description}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { backgroundColor: '#4F46E5', borderRadius: 16, padding: 20, gap: 6 },
  name: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  sub: { fontSize: 13, color: '#E0E7FF' },
  hash: { fontSize: 11, color: '#C7D2FE', fontFamily: 'monospace', marginTop: 6 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  title: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  badgeItem: { backgroundColor: '#FFFBEB', padding: 12, borderRadius: 10 },
  badgeTitle: { fontWeight: '700', color: '#92400E', fontSize: 14 },
  badgeDesc: { color: '#78350F', fontSize: 12, marginTop: 2 },
});
