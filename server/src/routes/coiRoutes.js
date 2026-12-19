const express = require('express');
const requireAuth = require('../middlewares/auth');
const { requireTenant, requireRole } = require('../middlewares/tenant');
const {
  createCoiRequest,
  listCoiRequests,
  updateCoiRequest,
} = require('../controllers/coiController');

const router = express.Router();

router.use(requireAuth, requireTenant);

router.get('/', listCoiRequests);
router.post('/', requireRole('admin', 'producer', 'csr'), createCoiRequest);
router.patch('/:id', requireRole('admin', 'csr'), updateCoiRequest);

module.exports = router;