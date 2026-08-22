const express = require('express');
const router = express.Router();
const { registerUser, loginUser, requestPasswordReset } = require('../controllers/authController');

// POST /api/auth/register
router.post('/register', registerUser);

// POST /api/auth/login
router.post('/login', loginUser);

// POST /api/auth/forgot-password
router.post('/forgot-password', requestPasswordReset);

module.exports = router;
