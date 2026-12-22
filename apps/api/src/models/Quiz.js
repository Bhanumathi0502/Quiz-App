const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ['standard', 'adaptive', 'blind', 'live_battle', 'scenario', 'coding'],
      default: 'standard',
    },
    questionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
      },
    ],
    conceptIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'KnowledgeConcept',
      },
    ],
    durationMinutes: {
      type: Number,
      default: 15,
      min: 1,
      max: 180,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    allowConfidence: {
      type: Boolean,
      default: true,
    },
    allowExplainAnswer: {
      type: Boolean,
      default: true,
    },
    voiceEnabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

quizSchema.index({ creatorId: 1, isPublished: 1 });

module.exports = mongoose.model('Quiz', quizSchema);
