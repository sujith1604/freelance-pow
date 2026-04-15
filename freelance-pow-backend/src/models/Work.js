const mongoose = require('mongoose');

const WorkSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  content: {
    type: String,
    required: true
  },
  hash: {
    type: String
  },
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  similarityScore: {
    type: Number
  },
  matchedWorkId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Work'
  },
  proofLink: {
    type: String
  },
  proofScore: {
    type: Number
  },
  proofType: {
    type: String
  },
  freelancerType: {
    type: String
  },
  gigMatchScore: {
    type: Number
  },
  gigMatchReason: {
    type: String
  },
  aiConfidence: {
    type: Number
  },
  finalRisk: {
    type: String,
    enum: ['low', 'medium', 'high']
  },
  decisionReason: {
    type: String
  },
  validationDetails: {
    type: mongoose.Schema.Types.Mixed
  },
  verifiedAt: {
    type: Date
  }
}, { timestamps: true });

module.exports = mongoose.model('Work', WorkSchema);
