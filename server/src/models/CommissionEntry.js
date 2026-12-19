const mongoose = require('mongoose');

const commissionEntrySchema = new mongoose.Schema(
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
    carrierName: {
      type: String,
      required: true,
      trim: true,
    },
    statementDate: {
      type: Date,
      required: true,
    },
    grossPremium: {
      type: Number,
      required: true,
      min: 0,
    },
    commissionRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    commissionAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'reconciled', 'disputed', 'paid'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

commissionEntrySchema.index({ agencyId: 1, statementDate: -1, status: 1 });

module.exports = mongoose.model('CommissionEntry', commissionEntrySchema);