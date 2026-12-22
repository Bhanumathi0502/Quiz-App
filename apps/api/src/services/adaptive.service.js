const { ADAPTIVE_CONFIG } = require('@quizmaster/shared');

function updateAbility(currentAbility, { isCorrect, confidenceLevel, timeSpentMs }) {
  const ability = Number(currentAbility) || ADAPTIVE_CONFIG.INITIAL_ABILITY;
  const highConf = Number(confidenceLevel) >= ADAPTIVE_CONFIG.HIGH_CONFIDENCE_THRESHOLD;
  const fast = Number(timeSpentMs) > 0 && Number(timeSpentMs) <= ADAPTIVE_CONFIG.FAST_ANSWER_MS;

  let delta;
  if (isCorrect) {
    delta = highConf && fast ? 0.75 : 0.5;
  } else {
    delta = highConf ? -0.75 : -0.5;
  }

  const next = Math.min(
    ADAPTIVE_CONFIG.MAX_ABILITY,
    Math.max(ADAPTIVE_CONFIG.MIN_ABILITY, ability + delta)
  );
  return Number(next.toFixed(2));
}

function selectNextAdaptiveQuestion(targetAbility, candidateQuestions = [], answeredIds = new Set()) {
  const remaining = candidateQuestions.filter(
    (q) => !answeredIds.has(q._id.toString())
  );
  if (remaining.length === 0) return null;

  const roundedTarget = Math.round(targetAbility);
  remaining.sort((a, b) => {
    const diffA = Math.abs((a.difficulty || 3) - roundedTarget);
    const diffB = Math.abs((b.difficulty || 3) - roundedTarget);
    return diffA - diffB;
  });

  return remaining[0];
}

module.exports = {
  updateAbility,
  selectNextAdaptiveQuestion,
};
