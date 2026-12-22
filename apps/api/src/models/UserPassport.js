const mongoose = require('mongoose');

const earnedBadgeSchema = new mongoose.Schema(
  {
    badgeId: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userPassportSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    credentialHash: {
      type: String,
      required: true,
      unique: true,
    },
    badges: {
      type: [earnedBadgeSchema],
      default: [],
    },
    masteredConcepts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'KnowledgeConcept',
      },
    ],
    totalQuizzes: {
      type: Number,
      default: 0,
    },
    avgAccuracy: {
      type: Number,
      default: 0,
    },
    liveWins: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('UserPassport', userPassportSchema);
