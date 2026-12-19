const express = require('express');
const requireAuth = require('../middlewares/auth');
const { requireTenant, requireRole } = require('../middlewares/tenant');
const { createPolicy, listPolicies, updatePolicy } = require('../controllers/policyController');

const router = express.Router();

router.use(requireAuth, requireTenant);

router.get('/', listPolicies);
router.post('/', requireRole('admin', 'producer', 'csr'), createPolicy);
router.patch('/:id', requireRole('admin', 'producer', 'csr'), updatePolicy);

module.exports = router;