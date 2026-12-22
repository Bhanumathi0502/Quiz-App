const mongoose = require('mongoose');

const reverseQuestionSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    givenAnswer: {
      type: String,
      required: true,
      trim: true,
    },
    conceptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeConcept',
      required: true,
    },
    createdPrompt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    options: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['pending_review', 'approved', 'rejected'],
      default: 'pending_review',
    },
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    qualityScore: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },
    feedback: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

reverseQuestionSchema.index({ status: 1, conceptId: 1 });

module.exports = mongoose.model('ReverseQuestion', reverseQuestionSchema);
