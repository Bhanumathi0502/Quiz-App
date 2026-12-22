const request = require('supertest');
const app = require('../../src/app');

describe('Full System Integration: All Core & Intelligence Modules', () => {
  it('runs end-to-end teacher -> student -> intelligence -> passport flow', async () => {
    const teacherReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Prof. Rao',
      email: 'rao@example.com',
      password: 'Password123',
      role: 'teacher',
    });
    const teacherToken = teacherReg.body.accessToken;

    const studentReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Ananya Student',
      email: 'ananya@example.com',
      password: 'Password123',
      role: 'student',
    });
    const studentToken = studentReg.body.accessToken;

    // 1. Create Concept
    const conceptRes = await request(app)
      .post('/api/v1/concepts')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Binary Search', subject: 'Algorithms' });
    expect(conceptRes.status).toBe(201);
    const conceptId = conceptRes.body.concept._id;

    // 2. Create Question + Check Question DNA
    const q1Res = await request(app)
      .post('/api/v1/questions')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        type: 'mcq',
        prompt: 'What is the worst-case time complexity of binary search on a sorted array?',
        options: ['O(log n)', 'O(n)', 'O(n^2)', 'O(1)'],
        correctAnswer: 'O(log n)',
        difficulty: 3,
        conceptId,
        rubricKeywords: ['divide', 'half', 'logarithmic'],
      });
    expect(q1Res.status).toBe(201);

    const dnaRes = await request(app)
      .post('/api/v1/questions/check-dna')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        prompt: 'What is the worst-case time complexity of binary search on a sorted array?',
        conceptId,
      });
    expect(dnaRes.status).toBe(200);
    expect(dnaRes.body.hasDuplicates).toBe(true);

    // 3. Create Coding Question & Execute
    const codeQRes = await request(app)
      .post('/api/v1/questions')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        type: 'coding',
        prompt: 'Return the double of input number',
        correctAnswer: 'passed',
        difficulty: 2,
        conceptId,
        codeLanguage: 'javascript',
        testCases: [{ input: '4', expectedOutput: '8', isHidden: false }],
      });
    expect(codeQRes.status).toBe(201);

    const codeExec = await request(app)
      .post('/api/v1/coding/execute')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        questionId: codeQRes.body.question._id,
        language: 'javascript',
        sourceCode: 'function solve(input) { return Number(input) * 2; }',
      });
    expect(codeExec.status).toBe(200);
    expect(codeExec.body.passedTests).toBe(1);

    // 4. Create Quiz & Verify Answer Stripping on /start
    const quizRes = await request(app)
      .post('/api/v1/quizzes')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Algorithms Blind Adaptive Check',
        mode: 'blind',
        questionIds: [q1Res.body.question._id],
        conceptIds: [conceptId],
      });
    expect(quizRes.status).toBe(201);

    const startRes = await request(app)
      .get(`/api/v1/quizzes/${quizRes.body.quiz._id}/start`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(startRes.status).toBe(200);
    expect(startRes.body.questions[0].correctAnswer).toBeUndefined();

    // 5. Submit Wrong High-Confidence Answer -> triggers Misconception + Retention + MistakeLog
    const attemptId = startRes.body.attemptId;
    const ansRes = await request(app)
      .post(`/api/v1/attempts/${attemptId}/answer`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        questionId: q1Res.body.question._id,
        selectedAnswer: 'O(n)',
        confidenceLevel: 5,
        explanationText: 'Because it checks every element',
        timeSpentMs: 1200,
      });
    expect(ansRes.status).toBe(200);

    const submitRes = await request(app)
      .post(`/api/v1/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ tabSwitchCount: 0 });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.badgesEarned.length).toBeGreaterThanOrEqual(1);

    // 6. Blind Mode Grading Queue masks student identity
    const queueRes = await request(app)
      .get('/api/v1/teacher/grading-queue')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(queueRes.status).toBe(200);
    expect(queueRes.body.submissions[0].studentDisplay).toMatch(/^Candidate-/);

    // 7. Retention, Mistakes, Analytics, What-If & Passport Verify
    const retRes = await request(app)
      .get('/api/v1/retention/due')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(retRes.body.dueItems.length).toBe(1);

    const misRes = await request(app)
      .get('/api/v1/mistakes/practice')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(misRes.body.mistakes.length).toBe(1);

    const analyticsRes = await request(app)
      .get('/api/v1/analytics/student/me')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(analyticsRes.body.gaps.length).toBe(1);

    const whatIfRes = await request(app)
      .post('/api/v1/analytics/what-if')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ targetConceptIds: [conceptId], simulatedAccuracy: 100 });
    expect(whatIfRes.body.projectedOverall).toBe(100);

    const passportRes = await request(app)
      .get('/api/v1/passport/me')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(passportRes.status).toBe(200);
    const hash = passportRes.body.passport.credentialHash;

    const verifyRes = await request(app).get(`/api/v1/passport/verify/${hash}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.valid).toBe(true);
  });
});
