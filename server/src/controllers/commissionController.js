const mongoose = require('mongoose');
const { z } = require('zod');
const CommissionEntry = require('../models/CommissionEntry');
const Policy = require('../models/Policy');

const createCommissionSchema = z.object({
  policyId: z.string().min(1),
  carrierName: z.string().min(2).max(120).optional(),
  statementDate: z.coerce.date(),
  grossPremium: z.number().nonnegative(),
  commissionRate: z.number().min(0).max(100),
  commissionAmount: z.number().nonnegative().optional(),
  status: z.enum(['pending', 'reconciled', 'disputed', 'paid']).optional().default('pending'),
});

const updateCommissionSchema = z.object({
  statementDate: z.coerce.date().optional(),
  grossPremium: z.number().nonnegative().optional(),
  commissionRate: z.number().min(0).max(100).optional(),
  commissionAmount: z.number().nonnegative().optional(),
  status: z.enum(['pending', 'reconciled', 'disputed', 'paid']).optional(),
});

async function createCommission(req, res, next) {
  try {
    const parsed = createCommissionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const agencyId = req.tenant.agencyId;
    const { policyId, statementDate, grossPremium, commissionRate, status } = parsed.data;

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

    const computedAmount =
      parsed.data.commissionAmount !== undefined
        ? parsed.data.commissionAmount
        : Number(((grossPremium * commissionRate) / 100).toFixed(2));

    const entry = await CommissionEntry.create({
      agencyId,
      policyId: policy._id,
      carrierName: parsed.data.carrierName || policy.carrierName,
      statementDate,
      grossPremium,
      commissionRate,
      commissionAmount: computedAmount,
      status,
    });

    return res.status(201).json({
      success: true,
      data: entry,
    });
  } catch (err) {
    next(err);
  }
}

async function listCommissions(req, res, next) {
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

    const entries = await CommissionEntry.find(filter)
      .populate('policyId', 'policyNumber insuredName carrierName lineOfBusiness')
      .sort({ statementDate: -1 })
      .lean();

    const totalCommission = entries.reduce((sum, item) => sum + (item.commissionAmount || 0), 0);

    return res.status(200).json({
      success: true,
      count: entries.length,
      totalCommission: Number(totalCommission.toFixed(2)),
      data: entries,
    });
  } catch (err) {
    next(err);
  }
}

async function updateCommission(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid commission entry ID' });
    }

    const parsed = updateCommissionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const agencyId = req.tenant.agencyId;
    const entry = await CommissionEntry.findOneAndUpdate(
      { _id: req.params.id, agencyId },
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).populate('policyId', 'policyNumber insuredName carrierName');

    if (!entry) {
      return res.status(404).json({ success: false, message: 'Commission entry not found' });
    }

    return res.status(200).json({
      success: true,
      data: entry,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createCommission,
  listCommissions,
  updateCommission,
};