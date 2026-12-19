const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema(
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
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    lineOfBusiness: {
      type: String,
      enum: ['commercial_auto', 'general_liability', 'workers_comp', 'property', 'bop', 'other'],
      default: 'general_liability',
    },
    estimatedPremium: {
      type: Number,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: ['new', 'contacted', 'quoted', 'won', 'lost'],
      default: 'new',
    },
    source: {
      type: String,
      trim: true,
      default: 'inbound',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

leadSchema.index({ agencyId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Lead', leadSchema);