const mongoose = require('mongoose');
const { z } = require('zod');
const User = require('../models/User');
const Lead = require('../models/Lead');
const Policy = require('../models/Policy');
const CommissionEntry = require('../models/CommissionEntry');
const CoiRequest = require('../models/CoiRequest');

const createTeamUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  role: z.enum(['admin', 'producer', 'csr']).default('producer'),
});

async function getDashboardSummary(req, res, next) {
  try {
    const agencyId = new mongoose.Types.ObjectId(req.tenant.agencyId);
    const now = new Date();
    const in60Days = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

    const [
      openLeadsCount,
      pipelineAgg,
      activePoliciesCount,
      expiringPoliciesCount,
      commissionAgg,
      openCoiCount,
    ] = await Promise.all([
      Lead.countDocuments({ agencyId, status: { $in: ['new', 'contacted', 'quoted'] } }),
      Lead.aggregate([
        { $match: { agencyId, status: { $in: ['new', 'contacted', 'quoted'] } } },
        { $group: { _id: null, totalEstimatedPremium: { $sum: '$estimatedPremium' } } },
      ]),
      Policy.countDocuments({ agencyId, status: { $in: ['active', 'expiring_soon'] } }),
      Policy.countDocuments({
        agencyId,
        status: { $in: ['active', 'expiring_soon'] },
        expirationDate: { $gte: now, $lte: in60Days },
      }),
      CommissionEntry.aggregate([
        { $match: { agencyId } },
        {
          $group: {
            _id: '$status',
            totalAmount: { $sum: '$commissionAmount' },
            count: { $sum: 1 },
          },
        },
      ]),
      CoiRequest.countDocuments({ agencyId, status: { $in: ['requested', 'in_review'] } }),
    ]);

    const commissionsByStatus = commissionAgg.reduce((acc, row) => {
      acc[row._id] = {
        count: row.count,
        totalAmount: Number((row.totalAmount || 0).toFixed(2)),
      };
      return acc;
    }, {});

    return res.status(200).json({
      success: true,
      data: {
        agency: req.tenant.agency,
        kpis: {
          openLeads: openLeadsCount,
          pipelineEstimatedPremium: Number(
            (pipelineAgg[0]?.totalEstimatedPremium || 0).toFixed(2)
          ),
          activePolicies: activePoliciesCount,
          expiringWithin60Days: expiringPoliciesCount,
          openCoiRequests: openCoiCount,
          commissionsByStatus,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listTeamUsers(req, res, next) {
  try {
    const users = await User.find({ agencyId: req.tenant.agencyId })
      .select('name email role isActive createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (err) {
    next(err);
  }
}

async function createTeamUser(req, res, next) {
  try {
    const parsed = createTeamUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const agencyId = req.tenant.agencyId;
    const normalizedEmail = parsed.data.email.toLowerCase().trim();

    const user = await User.create({
      agencyId,
      name: parsed.data.name.trim(),
      email: normalizedEmail,
      passwordHash: parsed.data.password,
      role: parsed.data.role,
    });

    return res.status(201).json({
      success: true,
      data: {
        id: user._id,
        agencyId: user.agencyId,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists in your agency',
      });
    }
    next(err);
  }
}

module.exports = {
  getDashboardSummary,
  listTeamUsers,
  createTeamUser,
};