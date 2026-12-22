const STOPWORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'of', 'to', 'in',
  'for', 'with', 'that', 'this', 'what', 'how', 'why', 'when', 'where', 'who',
  'are', 'was', 'were', 'be', 'been', 'it', 'by', 'from', 'as', 'do', 'does',
]);

function tokenize(text = '') {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

function computeTfVector(text) {
  const tokens = tokenize(text);
  if (tokens.length === 0) return {};
  const counts = {};
  for (const t of tokens) {
    counts[t] = (counts[t] || 0) + 1;
  }
  const vec = {};
  for (const [term, count] of Object.entries(counts)) {
    vec[term] = Number((count / tokens.length).toFixed(6));
  }
  return vec;
}

function cosineSimilarity(vecA = {}, vecB = {}) {
  const keysA = Object.keys(vecA);
  const keysB = Object.keys(vecB);
  if (keysA.length === 0 || keysB.length === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const k of keysA) {
    const valA = vecA[k] || 0;
    normA += valA * valA;
    if (vecB[k]) {
      dot += valA * vecB[k];
    }
  }
  for (const k of keysB) {
    const valB = vecB[k] || 0;
    normB += valB * valB;
  }

  if (normA === 0 || normB === 0) return 0;
  return Number((dot / (Math.sqrt(normA) * Math.sqrt(normB))).toFixed(4));
}

function mapToPlainObject(dnaMap) {
  if (!dnaMap) return {};
  if (dnaMap instanceof Map) {
    return Object.fromEntries(dnaMap.entries());
  }
  return dnaMap;
}

function findSimilarQuestions(prompt, existingQuestions = [], threshold = 0.75) {
  const targetVec = computeTfVector(prompt);
  const matches = [];

  for (const q of existingQuestions) {
    const existingVec =
      q.dnaVector && (q.dnaVector.size > 0 || Object.keys(q.dnaVector).length > 0)
        ? mapToPlainObject(q.dnaVector)
        : computeTfVector(q.prompt);

    const similarity = cosineSimilarity(targetVec, existingVec);
    if (similarity >= threshold) {
      matches.push({
        questionId: q._id ? q._id.toString() : q.id,
        prompt: q.prompt,
        similarity,
      });
    }
  }

  matches.sort((a, b) => b.similarity - a.similarity);
  return matches;
}

module.exports = {
  tokenize,
  computeTfVector,
  cosineSimilarity,
  findSimilarQuestions,
};
