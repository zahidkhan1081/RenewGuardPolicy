const Agency = require('../models/Agency');

async function requireTenant(req, res, next) {
  try {
    if (!req.user || !req.user.agencyId) {
      return res.status(403).json({
        success: false,
        message: 'Tenant context missing',
      });
    }

    const agency = await Agency.findById(req.user.agencyId).lean();
    if (!agency || !agency.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Agency is inactive or not found',
      });
    }

    req.tenant = {
      agencyId: agency._id,
      agency,
    };
    next();
  } catch (err) {
    next(err);
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions for this action',
      });
    }
    next();
  };
}

module.exports = {
  requireTenant,
  requireRole,
};