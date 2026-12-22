import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import apiClient from '../../src/api/client';
import { useAuth } from '../../src/context/AuthContext';

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    if (user?.role === 'student') {
      apiClient.get('/analytics/student/me').then((res) => setSummary(res.data.summary));
    } else if (user?.role === 'teacher') {
      apiClient.get('/analytics/teacher/overview').then((res) => setSummary(res.data));
    } else if (user?.role === 'admin') {
      apiClient.get('/analytics/admin/overview').then((res) => setSummary(res.data));
    }
  }, [user]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <Text style={styles.greeting}>Welcome, {user?.name}</Text>
        <Text style={styles.meta}>
          {user?.role?.toUpperCase()} • {user?.xp || 0} XP
        </Text>
      </View>

      {user?.role === 'student' && (
        <View style={styles.grid}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Avg Accuracy</Text>
            <Text style={styles.statValue}>{summary?.avgAccuracy || 0}%</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Quizzes</Text>
            <Text style={styles.statValue}>{summary?.totalAttempts || 0}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Due Revisions</Text>
            <Text style={styles.statValue}>{summary?.dueRetentionCount || 0}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Mistakes</Text>
            <Text style={styles.statValue}>{summary?.activeMistakesCount || 0}</Text>
          </View>
        </View>
      )}

      <View style={styles.actionsCard}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <Pressable style={styles.actionBtn} onPress={() => router.push('/(tabs)/quizzes')}>
          <Text style={styles.actionText}>Take Adaptive / Standard Quiz</Text>
        </Pressable>
        <Pressable style={styles.actionBtn} onPress={() => router.push('/retention' as any)}>
          <Text style={styles.actionText}>Retention & Mistake Practice</Text>
        </Pressable>
        <Pressable style={styles.actionBtn} onPress={() => router.push('/live' as any)}>
          <Text style={styles.actionText}>Join Live Quiz Battle</Text>
        </Pressable>
      </View>

      <Pressable style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 14 },
  heroCard: {
    backgroundColor: '#4F46E5',
    borderRadius: 16,
    padding: 20,
  },
  greeting: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  meta: { fontSize: 13, color: '#E0E7FF', marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statBox: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statLabel: { fontSize: 12, color: '#64748B' },
  statValue: { fontSize: 22, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  actionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  actionBtn: {
    backgroundColor: '#EEF2FF',
    padding: 14,
    borderRadius: 10,
  },
  actionText: { color: '#4338CA', fontWeight: '600', fontSize: 14 },
  logoutButton: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutText: { color: '#B91C1C', fontWeight: '600' },
});
