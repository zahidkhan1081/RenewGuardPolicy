const express = require('express');
const { registerAgency, login } = require('../controllers/authController');

const router = express.Router();

router.post('/register-agency', registerAgency);
router.post('/login', login);

module.exports = router;