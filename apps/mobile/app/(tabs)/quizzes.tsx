import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import apiClient from '../../src/api/client';

export default function QuizzesTab() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<any[]>([]);

  useEffect(() => {
    apiClient.get('/quizzes').then((res) => setQuizzes(res.data.quizzes || []));
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {quizzes.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No quizzes published yet.</Text>
        </View>
      ) : (
        quizzes.map((q) => (
          <View key={q._id} style={styles.card}>
            <Text style={styles.badge}>{String(q.mode).toUpperCase()}</Text>
            <Text style={styles.title}>{q.title}</Text>
            <Text style={styles.meta}>
              {q.questionIds?.length || 0} Questions • {q.durationMinutes} min
            </Text>
            <Pressable
              style={styles.startBtn}
              onPress={() => router.push(`/quiz/${q._id}` as any)}
            >
              <Text style={styles.startBtnText}>Start Quiz</Text>
            </Pressable>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  empty: { padding: 24, alignItems: 'center' },
  emptyText: { color: '#64748B' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  badge: { fontSize: 11, fontWeight: '700', color: '#4F46E5', marginBottom: 4 },
  title: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  meta: { fontSize: 13, color: '#64748B', marginTop: 4, marginBottom: 12 },
  startBtn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  startBtnText: { color: '#FFFFFF', fontWeight: '600' },
});
