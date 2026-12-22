const Question = require('../models/Question');
const { computeTfVector, findSimilarQuestions } = require('../services/questionDna.service');

async function checkQuestionDna(req, res, next) {
  try {
    const { prompt, conceptId } = req.body;
    const filter = conceptId ? { conceptId } : {};
    const existing = await Question.find(filter).select('prompt dnaVector').limit(200);
    const matches = findSimilarQuestions(prompt, existing, 0.7);
    return res.status(200).json({
      hasDuplicates: matches.length > 0,
      matches,
    });
  } catch (err) {
    return next(err);
  }
}

async function createQuestion(req, res, next) {
  try {
    const payload = req.body;
    const dnaVector = computeTfVector(payload.prompt);
    const question = await Question.create({
      ...payload,
      authorId: req.user._id,
      dnaVector,
    });
    return res.status(201).json({ question });
  } catch (err) {
    return next(err);
  }
}

async function bulkImportQuestions(req, res, next) {
  try {
    const { questions } = req.body;
    const existing = await Question.find({}).select('prompt dnaVector').limit(300);
    let insertedCount = 0;
    let duplicatesSkipped = 0;
    const createdIds = [];

    for (const item of questions) {
      const matches = findSimilarQuestions(item.prompt, existing, 0.85);
      if (matches.length > 0) {
        duplicatesSkipped += 1;
        continue;
      }
      const dnaVector = computeTfVector(item.prompt);
      const q = await Question.create({
        ...item,
        authorId: req.user._id,
        dnaVector,
      });
      existing.push(q);
      createdIds.push(q._id);
      insertedCount += 1;
    }

    return res.status(201).json({ insertedCount, duplicatesSkipped, createdIds });
  } catch (err) {
    return next(err);
  }
}

async function listQuestions(req, res, next) {
  try {
    const filter = {};
    if (req.query.conceptId) filter.conceptId = req.query.conceptId;
    if (req.query.difficulty) filter.difficulty = Number(req.query.difficulty);
    if (req.query.type) filter.type = req.query.type;
    if (req.query.flagged === 'true') filter['qualityStats.flagged'] = true;
    if (req.query.search) {
      filter.prompt = new RegExp(req.query.search.trim(), 'i');
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 25));

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .populate('conceptId', 'name subject')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Question.countDocuments(filter),
    ]);

    return res.status(200).json({
      questions,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateQuestion(req, res, next) {
  try {
    const update = { ...req.body };
    if (update.prompt) {
      update.dnaVector = computeTfVector(update.prompt);
    }
    const question = await Question.findByIdAndUpdate(
      req.params.id,
      { $set: update },
      { new: true }
    );
    if (!question) return res.status(404).json({ message: 'Question not found' });
    return res.status(200).json({ question });
  } catch (err) {
    return next(err);
  }
}

async function deleteQuestion(req, res, next) {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found' });
    return res.status(200).json({ message: 'Question deleted' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  checkQuestionDna,
  createQuestion,
  bulkImportQuestions,
  listQuestions,
  updateQuestion,
  deleteQuestion,
};
