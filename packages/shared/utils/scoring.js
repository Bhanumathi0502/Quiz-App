function classifyConfidenceQuadrant(isCorrect, confidenceLevel) {
  const highConf = Number(confidenceLevel) >= 4;
  if (isCorrect && highConf) return 'mastered';
  if (isCorrect && !highConf) return 'lucky_guess';
  if (!isCorrect && highConf) return 'misconception';
  return 'knowledge_gap';
}

function getNextRetentionInterval(currentInterval, isCorrect) {
  const intervals = [1, 3, 7, 30];
  if (!isCorrect) return 1;
  const idx = intervals.indexOf(Number(currentInterval));
  if (idx === -1 || idx === intervals.length - 1) return 30;
  return intervals[idx + 1];
}

module.exports = {
  classifyConfidenceQuadrant,
  getNextRetentionInterval,
};
