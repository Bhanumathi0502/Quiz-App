function analyzeAntiGuessing({ answers = [], questionMap = new Map(), tabSwitchCount = 0 }) {
  const flags = [];
  if (answers.length === 0) return flags;

  let fastLongCount = 0;
  let rapidWrongStreak = 0;
  let maxRapidWrongStreak = 0;
  const optionCounts = {};

  for (const ans of answers) {
    const q = questionMap.get(ans.questionId.toString());
    const promptLen = q?.prompt?.length || 0;
    const timeMs = Number(ans.timeSpentMs || 0);

    if (promptLen > 120 && timeMs > 0 && timeMs < 2500) {
      fastLongCount += 1;
    }

    if (!ans.isCorrect && timeMs > 0 && timeMs < 3000) {
      rapidWrongStreak += 1;
      maxRapidWrongStreak = Math.max(maxRapidWrongStreak, rapidWrongStreak);
    } else {
      rapidWrongStreak = 0;
    }

    if (ans.selectedAnswer) {
      const key = String(ans.selectedAnswer).trim();
      optionCounts[key] = (optionCounts[key] || 0) + 1;
    }
  }

  if (fastLongCount >= 2) {
    flags.push(`Rapid-fire answering on ${fastLongCount} long-prompt questions (<2.5s)`);
  }

  if (maxRapidWrongStreak >= 3) {
    flags.push(`Consecutive rapid wrong guesses detected (${maxRapidWrongStreak} in a row)`);
  }

  if (answers.length >= 4) {
    const maxSameOption = Math.max(...Object.values(optionCounts), 0);
    if (maxSameOption / answers.length >= 0.8) {
      flags.push('Uniform option-selection bias (>=80% identical answer)');
    }
  }

  if (Number(tabSwitchCount) >= 3) {
    flags.push(`Elevated tab/app switching detected (${tabSwitchCount} switches)`);
  }

  return flags;
}

module.exports = { analyzeAntiGuessing };
