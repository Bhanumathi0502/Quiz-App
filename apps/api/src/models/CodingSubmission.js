const mongoose = require('mongoose');

const codingSubmissionSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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
    language: {
      type: String,
      enum: ['javascript', 'python'],
      required: true,
    },
    sourceCode: {
      type: String,
      required: true,
    },
    passedTests: {
      type: Number,
      default: 0,
    },
    totalTests: {
      type: Number,
      default: 0,
    },
    executionTimeMs: {
      type: Number,
      default: 0,
    },
    stdout: {
      type: String,
      default: '',
    },
    stderr: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

codingSubmissionSchema.index({ studentId: 1, questionId: 1 });

module.exports = mongoose.model('CodingSubmission', codingSubmissionSchema);
