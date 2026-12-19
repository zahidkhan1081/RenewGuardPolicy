const mongoose = require('mongoose');

const policySchema = new mongoose.Schema(
  {
    agencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agency',
      required: true,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    policyNumber: {
      type: String,
      required: true,
      trim: true,
    },
    carrierName: {
      type: String,
      required: true,
      trim: true,
    },
    insuredName: {
      type: String,
      required: true,
      trim: true,
    },
    lineOfBusiness: {
      type: String,
      enum: ['commercial_auto', 'general_liability', 'workers_comp', 'property', 'bop', 'other'],
      required: true,
    },
    effectiveDate: {
      type: Date,
      required: true,
    },
    expirationDate: {
      type: Date,
      required: true,
    },
    premiumAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['active', 'expiring_soon', 'renewed', 'cancelled', 'expired'],
      default: 'active',
    },
  },
  { timestamps: true }
);

policySchema.index({ agencyId: 1, policyNumber: 1 }, { unique: true });
policySchema.index({ agencyId: 1, expirationDate: 1, status: 1 });

module.exports = mongoose.model('Policy', policySchema);