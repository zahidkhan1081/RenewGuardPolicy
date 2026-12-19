const mongoose = require('mongoose');
const { z } = require('zod');
const Policy = require('../models/Policy');
const User = require('../models/User');

const createPolicySchema = z.object({
  policyNumber: z.string().min(2).max(80),
  carrierName: z.string().min(2).max(120),
  insuredName: z.string().min(2).max(160),
  lineOfBusiness: z.enum([
    'commercial_auto',
    'general_liability',
    'workers_comp',
    'property',
    'bop',
    'other',
  ]),
  effectiveDate: z.coerce.date(),
  expirationDate: z.coerce.date(),
  premiumAmount: z.number().nonnegative(),
  status: z
    .enum(['active', 'expiring_soon', 'renewed', 'cancelled', 'expired'])
    .optional()
    .default('active'),
  assignedTo: z.string().optional().nullable(),
});

const updatePolicySchema = createPolicySchema.partial();

async function validateAssignee(agencyId, assignedTo) {
  if (!assignedTo) return null;
  if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
    const err = new Error('Invalid assignedTo user ID');
    err.statusCode = 400;
    throw err;
  }
  const assignee = await User.findOne({ _id: assignedTo, agencyId, isActive: true }).lean();
  if (!assignee) {
    const err = new Error('Assigned user not found in this agency');
    err.statusCode = 400;
    throw err;
  }
  return assignee._id;
}

async function createPolicy(req, res, next) {
  try {
    const parsed = createPolicySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    if (parsed.data.expirationDate <= parsed.data.effectiveDate) {
      return res.status(400).json({
        success: false,
        message: 'expirationDate must be after effectiveDate',
      });
    }

    const agencyId = req.tenant.agencyId;
    const assignedToId = await validateAssignee(agencyId, parsed.data.assignedTo);

    const policy = await Policy.create({
      ...parsed.data,
      agencyId,
      assignedTo: assignedToId,
    });

    return res.status(201).json({
      success: true,
      data: policy,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A policy with this policyNumber already exists in your agency',
      });
    }
    next(err);
  }
}

async function listPolicies(req, res, next) {
  try {
    const agencyId = req.tenant.agencyId;
    const { status, lineOfBusiness, expiringWithinDays } = req.query;

    const filter = { agencyId };
    if (status) filter.status = status;
    if (lineOfBusiness) filter.lineOfBusiness = lineOfBusiness;

    if (expiringWithinDays) {
      const days = Number(expiringWithinDays);
      if (Number.isNaN(days) || days < 1) {
        return res.status(400).json({
          success: false,
          message: 'expiringWithinDays must be a positive number',
        });
      }
      const now = new Date();
      const cutoff = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      filter.expirationDate = { $gte: now, $lte: cutoff };
      filter.status = { $in: ['active', 'expiring_soon'] };
    }

    const policies = await Policy.find(filter)
      .populate('assignedTo', 'name email role')
      .sort({ expirationDate: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: policies.length,
      data: policies,
    });
  } catch (err) {
    next(err);
  }
}

async function updatePolicy(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid policy ID' });
    }

    const parsed = updatePolicySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const agencyId = req.tenant.agencyId;
    const updates = { ...parsed.data };

    if ('assignedTo' in updates) {
      updates.assignedTo = await validateAssignee(agencyId, updates.assignedTo);
    }

    const policy = await Policy.findOneAndUpdate(
      { _id: req.params.id, agencyId },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('assignedTo', 'name email role');

    if (!policy) {
      return res.status(404).json({ success: false, message: 'Policy not found' });
    }

    return res.status(200).json({
      success: true,
      data: policy,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A policy with this policyNumber already exists in your agency',
      });
    }
    next(err);
  }
}

module.exports = {
  createPolicy,
  listPolicies,
  updatePolicy,
};