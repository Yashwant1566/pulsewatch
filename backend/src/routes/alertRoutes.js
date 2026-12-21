const express = require('express');
const { createAlert, deleteAlert, listAlerts } = require('../controllers/alertController');
const { createAlertSchema } = require('../auth/alertSchemas');
const { requireAuth } = require('../middleware/requireAuth');
const validateBody = require('../middleware/validateBody');
const { validateObjectId } = require('../middleware/validateParams');

const router = express.Router();
router.use(requireAuth);
router.get('/', listAlerts);
router.post('/', validateBody(createAlertSchema), createAlert);
router.delete('/:id', validateObjectId, deleteAlert);

module.exports = router;
