const { tokenize } = require('./questionDna.service');

function scoreExplanationRubric(explanationText = '', rubricKeywords = []) {
  if (!explanationText.trim()) return 0;
  if (!Array.isArray(rubricKeywords) || rubricKeywords.length === 0) {
    // Reward thoughtful length if teacher didn't specify keywords
    const tokens = tokenize(explanationText);
    return tokens.length >= 6 ? 1 : 0.5;
  }

  const lower = explanationText.toLowerCase();
  let matched = 0;
  for (const kw of rubricKeywords) {
    if (kw && lower.includes(kw.toLowerCase().trim())) {
      matched += 1;
    }
  }
  return Number((matched / rubricKeywords.length).toFixed(2));
}

function detectKnowledgeGaps(attempts = [], concepts = []) {
  const conceptMap = new Map();
  for (const c of concepts) {
    conceptMap.set(c._id.toString(), c);
  }

  const stats = new Map();

  for (const attempt of attempts) {
    for (const ans of attempt.answers || []) {
      const q = ans.questionId;
      if (!q || !q.conceptId) continue;
      const cid = q.conceptId.toString();
      if (!stats.has(cid)) {
        stats.set(cid, {
          conceptId: cid,
          total: 0,
          correct: 0,
          misconceptions: 0,
          confidenceSum: 0,
        });
      }
      const entry = stats.get(cid);
      entry.total += 1;
      if (ans.isCorrect) entry.correct += 1;
      if (ans.confidenceQuadrant === 'misconception') entry.misconceptions += 1;
      entry.confidenceSum += Number(ans.confidenceLevel || 3);
    }
  }

  const gaps = [];
  const conceptMastery = [];

  for (const [cid, s] of stats.entries()) {
    const concept = conceptMap.get(cid);
    const accuracy = Math.round((s.correct / s.total) * 100);
    const avgConfidence = Number((s.confidenceSum / s.total).toFixed(2));
    const isGap = accuracy < 60 || s.misconceptions >= 2;

    const item = {
      conceptId: cid,
      name: concept ? concept.name : 'Unknown Concept',
      subject: concept ? concept.subject : 'General',
      attempts: s.total,
      accuracy,
      avgConfidence,
      misconceptions: s.misconceptions,
      isGap,
      prerequisites: (concept?.prerequisites || []).map((p) => p.toString()),
    };

    conceptMastery.push(item);
    if (isGap) gaps.push(item);
  }

  // Prioritize root prerequisite gaps first, then lowest accuracy
  gaps.sort((a, b) => a.prerequisites.length - b.prerequisites.length || a.accuracy - b.accuracy);

  return { gaps, conceptMastery };
}

module.exports = {
  scoreExplanationRubric,
  detectKnowledgeGaps,
};
