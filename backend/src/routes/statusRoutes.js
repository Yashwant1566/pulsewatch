const express = require('express');
const { getPublicStatus } = require('../controllers/statusController');

const router = express.Router();
router.get('/:slug', getPublicStatus);

module.exports = router;
