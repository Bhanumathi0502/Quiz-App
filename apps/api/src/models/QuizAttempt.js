const mongoose = require('mongoose');

const answerEntrySchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    selectedAnswer: {
      type: String,
      default: '',
    },
    explanationText: {
      type: String,
      default: '',
    },
    explanationScore: {
      type: Number,
      default: 0,
    },
    confidenceLevel: {
      type: Number,
      min: 1,
      max: 5,
      default: 3,
    },
    confidenceQuadrant: {
      type: String,
      enum: ['mastered', 'lucky_guess', 'misconception', 'knowledge_gap'],
      default: 'knowledge_gap',
    },
    timeSpentMs: {
      type: Number,
      default: 0,
      min: 0,
    },
    difficultyAtTime: {
      type: Number,
      default: 3,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
    needsTeacherReview: {
      type: Boolean,
      default: false,
    },
    teacherScore: {
      type: Number,
      default: null,
    },
    teacherFeedback: {
      type: String,
      default: '',
    },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema(
  {
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    anonymousAlias: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['in_progress', 'submitted', 'graded'],
      default: 'in_progress',
      index: true,
    },
    currentAbility: {
      type: Number,
      default: 3.0,
    },
    answers: {
      type: [answerEntrySchema],
      default: [],
    },
    score: {
      type: Number,
      default: 0,
    },
    maxScore: {
      type: Number,
      default: 0,
    },
    accuracyPercent: {
      type: Number,
      default: 0,
    },
    antiGuessingFlags: {
      type: [String],
      default: [],
    },
    tabSwitchCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ studentId: 1, quizId: 1, createdAt: -1 });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
