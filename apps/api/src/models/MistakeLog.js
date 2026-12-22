const mongoose = require('mongoose');

const mistakeLogSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    conceptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeConcept',
      required: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    attemptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizAttempt',
      default: null,
    },
    mistakeCount: {
      type: Number,
      default: 1,
    },
    consecutiveCorrect: {
      type: Number,
      default: 0,
    },
    mastered: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

mistakeLogSchema.index({ studentId: 1, mastered: 1, conceptId: 1 });
mistakeLogSchema.index({ studentId: 1, questionId: 1 }, { unique: true });

module.exports = mongoose.model('MistakeLog', mistakeLogSchema);
