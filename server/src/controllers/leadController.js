const mongoose = require('mongoose');
const { z } = require('zod');
const Lead = require('../models/Lead');
const User = require('../models/User');

const createLeadSchema = z.object({
  fullName: z.string().min(2).max(120),
  companyName: z.string().max(160).optional().default(''),
  email: z.string().email().optional().or(z.literal('')).default(''),
  phone: z.string().max(40).optional().default(''),
  lineOfBusiness: z
    .enum(['commercial_auto', 'general_liability', 'workers_comp', 'property', 'bop', 'other'])
    .optional()
    .default('general_liability'),
  estimatedPremium: z.number().nonnegative().optional().default(0),
  status: z.enum(['new', 'contacted', 'quoted', 'won', 'lost']).optional().default('new'),
  source: z.string().max(80).optional().default('inbound'),
  notes: z.string().max(2000).optional().default(''),
  assignedTo: z.string().optional().nullable(),
});

const updateLeadSchema = createLeadSchema.partial();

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

async function createLead(req, res, next) {
  try {
    const parsed = createLeadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const agencyId = req.tenant.agencyId;
    const assignedToId = await validateAssignee(agencyId, parsed.data.assignedTo);

    const lead = await Lead.create({
      ...parsed.data,
      agencyId,
      assignedTo: assignedToId,
    });

    return res.status(201).json({
      success: true,
      data: lead,
    });
  } catch (err) {
    next(err);
  }
}

async function listLeads(req, res, next) {
  try {
    const agencyId = req.tenant.agencyId;
    const { status, lineOfBusiness, search } = req.query;

    const filter = { agencyId };
    if (status) filter.status = status;
    if (lineOfBusiness) filter.lineOfBusiness = lineOfBusiness;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ fullName: regex }, { companyName: regex }, { email: regex }];
    }

    const leads = await Lead.find(filter)
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: leads.length,
      data: leads,
    });
  } catch (err) {
    next(err);
  }
}

async function updateLead(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid lead ID' });
    }

    const parsed = updateLeadSchema.safeParse(req.body);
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

    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, agencyId },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('assignedTo', 'name email role');

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    return res.status(200).json({
      success: true,
      data: lead,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createLead,
  listLeads,
  updateLead,
};