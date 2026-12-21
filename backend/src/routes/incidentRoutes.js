const express = require('express');
const { listIncidents, updateIncident } = require('../controllers/incidentController');
const { updateIncidentSchema } = require('../auth/incidentSchemas');
const { requireAuth } = require('../middleware/requireAuth');
const validateBody = require('../middleware/validateBody');
const { validateObjectId } = require('../middleware/validateParams');

const router = express.Router();
router.use(requireAuth);
router.get('/', listIncidents);
router.patch('/:id', validateObjectId, validateBody(updateIncidentSchema), updateIncident);

module.exports = router;
