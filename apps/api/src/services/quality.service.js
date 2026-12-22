const QuizAttempt = require('../models/QuizAttempt');
const Question = require('../models/Question');

async function recomputeQuestionQuality(questionIds = []) {
  if (questionIds.length === 0) return [];

  const attempts = await QuizAttempt.find({
    status: { $in: ['submitted', 'graded'] },
    'answers.questionId': { $in: questionIds },
  }).select('studentId accuracyPercent answers');

  const sortedAttempts = [...attempts].sort((a, b) => b.accuracyPercent - a.accuracyPercent);
  const groupSize = Math.max(1, Math.floor(sortedAttempts.length * 0.27));
  const topIds = new Set(sortedAttempts.slice(0, groupSize).map((a) => a._id.toString()));
  const bottomIds = new Set(sortedAttempts.slice(-groupSize).map((a) => a._id.toString()));

  const updated = [];

  for (const qId of questionIds) {
    let total = 0;
    let correct = 0;
    let topTotal = 0;
    let topCorrect = 0;
    let bottomTotal = 0;
    let bottomCorrect = 0;

    for (const att of attempts) {
      const ans = att.answers.find((a) => a.questionId.toString() === qId.toString());
      if (!ans) continue;
      total += 1;
      if (ans.isCorrect) correct += 1;

      const attId = att._id.toString();
      if (topIds.has(attId)) {
        topTotal += 1;
        if (ans.isCorrect) topCorrect += 1;
      }
      if (bottomIds.has(attId)) {
        bottomTotal += 1;
        if (ans.isCorrect) bottomCorrect += 1;
      }
    }

    const correctRate = total > 0 ? Number((correct / total).toFixed(2)) : 0;
    const pTop = topTotal > 0 ? topCorrect / topTotal : 0;
    const pBottom = bottomTotal > 0 ? bottomCorrect / bottomTotal : 0;
    const discriminationIndex = total >= 10 ? Number((pTop - pBottom).toFixed(2)) : 0;

    let flagged = false;
    let flagReason = '';
    if (total >= 10) {
      if (correctRate > 0.9) {
        flagged = true;
        flagReason = 'Too easy (Facility Index > 0.90)';
      } else if (correctRate < 0.15) {
        flagged = true;
        flagReason = 'Too difficult or ambiguous (Facility Index < 0.15)';
      } else if (discriminationIndex < 0.15) {
        flagged = true;
        flagReason = 'Low/Negative Discrimination Index (< 0.15)';
      }
    }

    const qDoc = await Question.findByIdAndUpdate(
      qId,
      {
        $set: {
          qualityStats: {
            attempts: total,
            correctCount: correct,
            correctRate,
            discriminationIndex,
            flagged,
            flagReason,
          },
        },
      },
      { new: true }
    );
    if (qDoc) updated.push(qDoc);
  }

  return updated;
}

module.exports = { recomputeQuestionQuality };
