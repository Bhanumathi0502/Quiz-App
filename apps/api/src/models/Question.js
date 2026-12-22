const mongoose = require('mongoose');

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    expectedOutput: { type: String, required: true },
    isHidden: { type: Boolean, default: false },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['mcq', 'true_false', 'short_text', 'coding', 'scenario'],
      default: 'mcq',
    },
    prompt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    translations: {
      type: Map,
      of: new mongoose.Schema(
        {
          prompt: String,
          options: [String],
        },
        { _id: false }
      ),
      default: {},
    },
    options: {
      type: [String],
      default: [],
    },
    correctAnswer: {
      type: String,
      required: true,
    },
    explanation: {
      type: String,
      default: '',
    },
    rubricKeywords: {
      type: [String],
      default: [],
    },
    difficulty: {
      type: Number,
      min: 1,
      max: 5,
      default: 3,
      index: true,
    },
    conceptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeConcept',
      required: true,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    dnaVector: {
      type: Map,
      of: Number,
      default: {},
    },
    qualityStats: {
      attempts: { type: Number, default: 0 },
      correctCount: { type: Number, default: 0 },
      correctRate: { type: Number, default: 0 },
      discriminationIndex: { type: Number, default: 0 },
      flagged: { type: Boolean, default: false },
      flagReason: { type: String, default: '' },
    },
    codeLanguage: {
      type: String,
      enum: ['javascript', 'python', ''],
      default: '',
    },
    codeTemplate: {
      type: String,
      default: '',
    },
    testCases: {
      type: [testCaseSchema],
      default: [],
    },
  },
  { timestamps: true }
);

questionSchema.index({ conceptId: 1, difficulty: 1 });
questionSchema.index({ prompt: 'text', tags: 'text' });

module.exports = mongoose.model('Question', questionSchema);
