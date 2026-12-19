const mongoose = require('mongoose');
const { z } = require('zod');
const CoiRequest = require('../models/CoiRequest');
const Policy = require('../models/Policy');

const createCoiSchema = z.object({
  policyId: z.string().min(1),
  holderName: z.string().min(2).max(160),
  holderAddress: z.string().min(4).max(300),
  additionalInsured: z.boolean().optional().default(false),
  waiverOfSubrogation: z.boolean().optional().default(false),
  notes: z.string().max(1000).optional().default(''),
});

const updateCoiSchema = z.object({
  holderName: z.string().min(2).max(160).optional(),
  holderAddress: z.string().min(4).max(300).optional(),
  additionalInsured: z.boolean().optional(),
  waiverOfSubrogation: z.boolean().optional(),
  status: z.enum(['requested', 'in_review', 'issued', 'rejected']).optional(),
  notes: z.string().max(1000).optional(),
});

async function createCoiRequest(req, res, next) {
  try {
    const parsed = createCoiSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const agencyId = req.tenant.agencyId;
    const { policyId } = parsed.data;

    if (!mongoose.Types.ObjectId.isValid(policyId)) {
      return res.status(400).json({ success: false, message: 'Invalid policyId' });
    }

    const policy = await Policy.findOne({ _id: policyId, agencyId }).lean();
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found in this agency',
      });
    }

    const coi = await CoiRequest.create({
      ...parsed.data,
      agencyId,
      policyId: policy._id,
      requestedBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      data: coi,
    });
  } catch (err) {
    next(err);
  }
}

async function listCoiRequests(req, res, next) {
  try {
    const agencyId = req.tenant.agencyId;
    const { status, policyId } = req.query;

    const filter = { agencyId };
    if (status) filter.status = status;
    if (policyId) {
      if (!mongoose.Types.ObjectId.isValid(policyId)) {
        return res.status(400).json({ success: false, message: 'Invalid policyId filter' });
      }
      filter.policyId = policyId;
    }

    const requests = await CoiRequest.find(filter)
      .populate('policyId', 'policyNumber insuredName carrierName expirationDate status')
      .populate('requestedBy', 'name email role')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (err) {
    next(err);
  }
}

async function updateCoiRequest(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid COI request ID' });
    }

    const parsed = updateCoiSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const agencyId = req.tenant.agencyId;
    const coi = await CoiRequest.findOneAndUpdate(
      { _id: req.params.id, agencyId },
      { $set: parsed.data },
      { new: true, runValidators: true }
    )
      .populate('policyId', 'policyNumber insuredName carrierName')
      .populate('requestedBy', 'name email role');

    if (!coi) {
      return res.status(404).json({ success: false, message: 'COI request not found' });
    }

    return res.status(200).json({
      success: true,
      data: coi,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createCoiRequest,
  listCoiRequests,
  updateCoiRequest,
};