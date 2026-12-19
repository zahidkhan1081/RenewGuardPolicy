const express = require('express');
const requireAuth = require('../middlewares/auth');
const { requireTenant, requireRole } = require('../middlewares/tenant');
const { createLead, listLeads, updateLead } = require('../controllers/leadController');

const router = express.Router();

router.use(requireAuth, requireTenant);

router.get('/', listLeads);
router.post('/', requireRole('admin', 'producer', 'csr'), createLead);
router.patch('/:id', requireRole('admin', 'producer', 'csr'), updateLead);

module.exports = router;