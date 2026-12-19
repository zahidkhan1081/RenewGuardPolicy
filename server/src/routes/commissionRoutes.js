const express = require('express');
const requireAuth = require('../middlewares/auth');
const { requireTenant, requireRole } = require('../middlewares/tenant');
const {
  createCommission,
  listCommissions,
  updateCommission,
} = require('../controllers/commissionController');

const router = express.Router();

router.use(requireAuth, requireTenant);

router.get('/', listCommissions);
router.post('/', requireRole('admin', 'producer'), createCommission);
router.patch('/:id', requireRole('admin'), updateCommission);

module.exports = router;