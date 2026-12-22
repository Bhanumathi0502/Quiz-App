import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import apiClient from '../../src/api/client';

export default function MobileLiveBattleScreen() {
  const [code, setCode] = useState('');
  const [session, setSession] = useState<any>(null);
  const [error, setError] = useState('');

  async function handleCheck() {
    setError('');
    try {
      const res = await apiClient.get(`/live/sessions/${code.trim().toUpperCase()}`);
      setSession(res.data.session);
    } catch {
      setError('Live session not found.');
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Live Quiz Battle</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter 6-char Join Code"
        autoCapitalize="characters"
        value={code}
        onChangeText={setCode}
      />
      <Pressable style={styles.btn} onPress={handleCheck}>
        <Text style={styles.btnText}>Find Room</Text>
      </Pressable>
      {error ? <Text style={styles.err}>{error}</Text> : null}
      {session && (
        <View style={styles.card}>
          <Text style={styles.roomTitle}>{session.quizTitle}</Text>
          <Text>Status: {session.status} • {session.totalQuestions} Questions</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#F8FAFC', gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: '#0F172A' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
  },
  btn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
  err: { color: '#B91C1C' },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  roomTitle: { fontSize: 16, fontWeight: '700' },
});
