const express = require('express');
const {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} = require('../controllers/authController');
const { loginSchema, registerSchema } = require('../auth/schemas');
const { requireAuth } = require('../middleware/requireAuth');
const validateBody = require('../middleware/validateBody');

const router = express.Router();

router.post('/register', validateBody(registerSchema), registerUser);
router.post('/login', validateBody(loginSchema), loginUser);
router.post('/logout', logoutUser);
router.get('/me', requireAuth, getCurrentUser);

module.exports = router;
