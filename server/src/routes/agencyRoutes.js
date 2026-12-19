const express = require('express');
const requireAuth = require('../middlewares/auth');
const { requireTenant, requireRole } = require('../middlewares/tenant');
const {
  getDashboardSummary,
  listTeamUsers,
  createTeamUser,
} = require('../controllers/agencyController');

const router = express.Router();

router.use(requireAuth, requireTenant);

router.get('/me', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
      agency: req.tenant.agency,
    },
  });
});

router.get('/dashboard', getDashboardSummary);
router.get('/users', requireRole('admin'), listTeamUsers);
router.post('/users', requireRole('admin'), createTeamUser);

module.exports = router;