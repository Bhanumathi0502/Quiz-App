const mongoose = require('mongoose');

const retentionScheduleSchema = new mongoose.Schema(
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
    conceptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeConcept',
      required: true,
    },
    intervalDay: {
      type: Number,
      enum: [1, 3, 7, 30],
      default: 1,
    },
    nextReviewAt: {
      type: Date,
      required: true,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'overdue'],
      default: 'pending',
    },
    completed30Day: {
      type: Boolean,
      default: false,
    },
    history: [
      {
        reviewedAt: Date,
        intervalDay: Number,
        isCorrect: Boolean,
      },
    ],
  },
  { timestamps: true }
);

retentionScheduleSchema.index({ studentId: 1, status: 1, nextReviewAt: 1 });
retentionScheduleSchema.index({ studentId: 1, questionId: 1 }, { unique: true });

module.exports = mongoose.model('RetentionSchedule', retentionScheduleSchema);
