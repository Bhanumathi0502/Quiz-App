const mongoose = require('mongoose');

const knowledgeConceptSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      default: '',
      maxlength: 500,
    },
    parentConceptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'KnowledgeConcept',
      default: null,
    },
    prerequisites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'KnowledgeConcept',
      },
    ],
    difficultyWeight: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

knowledgeConceptSchema.index({ subject: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('KnowledgeConcept', knowledgeConceptSchema);
