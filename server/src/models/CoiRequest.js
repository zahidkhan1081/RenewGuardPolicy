const mongoose = require('mongoose');

const coiRequestSchema = new mongoose.Schema(
  {
    agencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agency',
      required: true,
      index: true,
    },
    policyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Policy',
      required: true,
      index: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    holderName: {
      type: String,
      required: true,
      trim: true,
    },
    holderAddress: {
      type: String,
      required: true,
      trim: true,
    },
    additionalInsured: {
      type: Boolean,
      default: false,
    },
    waiverOfSubrogation: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['requested', 'in_review', 'issued', 'rejected'],
      default: 'requested',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

coiRequestSchema.index({ agencyId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('CoiRequest', coiRequestSchema);