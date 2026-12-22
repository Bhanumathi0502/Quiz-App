import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import apiClient from '../../src/api/client';

export default function MobileTakeQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [quiz, setQuiz] = useState<any>(null);
  const [attemptId, setAttemptId] = useState('');
  const [questions, setQuestions] = useState<any[]>([]);
  const [index, setIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [confidence, setConfidence] = useState(3);
  const [explanation, setExplanation] = useState('');
  const [result, setResult] = useState<any>(null);
  const startRef = useRef(Date.now());

  useEffect(() => {
    apiClient.get(`/quizzes/${id}/start`).then((res) => {
      setAttemptId(res.data.attemptId);
      setQuiz(res.data.quiz);
      setQuestions(res.data.questions || []);
      startRef.current = Date.now();
    });
  }, [id]);

  const currentQ = questions[index];

  async function handleNext() {
    if (!currentQ) return;
    const ansRes = await apiClient.post(`/attempts/${attemptId}/answer`, {
      questionId: currentQ.id,
      selectedAnswer,
      confidenceLevel: confidence,
      explanationText: explanation,
      timeSpentMs: Date.now() - startRef.current,
    });

    setSelectedAnswer('');
    setExplanation('');
    setConfidence(3);
    startRef.current = Date.now();

    if (quiz?.mode === 'adaptive' && ansRes.data.nextQuestion) {
      setQuestions((prev) => [...prev, ansRes.data.nextQuestion]);
      setIndex((i) => i + 1);
      return;
    }
    if (quiz?.mode !== 'adaptive' && index + 1 < questions.length) {
      setIndex((i) => i + 1);
      return;
    }

    const finRes = await apiClient.post(`/attempts/${attemptId}/submit`, {
      tabSwitchCount: 0,
    });
    setResult(finRes.data);
  }

  if (result) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Quiz Completed!</Text>
        <Text style={styles.score}>
          Score: {result.score}/{result.maxScore} ({result.accuracyPercent}%)
        </Text>
        <Pressable style={styles.btn} onPress={() => router.replace('/(tabs)/quizzes')}>
          <Text style={styles.btnText}>Back to Quizzes</Text>
        </Pressable>
      </View>
    );
  }

  if (!currentQ) {
    return (
      <View style={styles.center}>
        <Text>Loading quiz...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.meta}>
        {quiz?.title} • Q{index + 1}/{quiz?.totalQuestions}
      </Text>
      <Text style={styles.prompt}>{currentQ.prompt}</Text>

      {(currentQ.options || []).map((opt: string) => (
        <Pressable
          key={opt}
          onPress={() => setSelectedAnswer(opt)}
          style={[styles.option, selectedAnswer === opt && styles.optionActive]}
        >
          <Text style={selectedAnswer === opt ? styles.optionTextActive : styles.optionText}>
            {opt}
          </Text>
        </Pressable>
      ))}

      <Text style={styles.label}>Confidence (1–5): {confidence}</Text>
      <View style={styles.confRow}>
        {[1, 2, 3, 4, 5].map((lvl) => (
          <Pressable
            key={lvl}
            onPress={() => setConfidence(lvl)}
            style={[styles.confBtn, confidence === lvl && styles.confBtnActive]}
          >
            <Text style={confidence === lvl ? styles.confTextActive : undefined}>{lvl}</Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        style={styles.input}
        placeholder="Explain your answer (optional)"
        value={explanation}
        onChangeText={setExplanation}
        multiline
      />

      <Pressable style={styles.btn} onPress={handleNext}>
        <Text style={styles.btnText}>Save & Continue</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 12 },
  meta: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700' },
  score: { fontSize: 18, color: '#4F46E5', fontWeight: '700' },
  prompt: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  option: {
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  optionActive: { borderColor: '#4F46E5', backgroundColor: '#EEF2FF' },
  optionText: { color: '#0F172A' },
  optionTextActive: { color: '#4338CA', fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginTop: 6 },
  confRow: { flexDirection: 'row', gap: 8 },
  confBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  confBtnActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  confTextActive: { color: '#FFFFFF', fontWeight: '700' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    minHeight: 70,
  },
  btn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
});
