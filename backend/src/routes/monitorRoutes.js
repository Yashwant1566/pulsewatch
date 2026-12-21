const express = require('express');
const {
  checkMonitor,
  createMonitor,
  deleteMonitor,
  getMonitor,
  getMonitorChecks,
  listMonitors,
  updateMonitor,
} = require('../controllers/monitorController');
const { checkQuerySchema, createMonitorSchema, updateMonitorSchema } = require('../auth/monitorSchemas');
const { requireAuth } = require('../middleware/requireAuth');
const validateBody = require('../middleware/validateBody');
const validateQuery = require('../middleware/validateQuery');
const { validateObjectId } = require('../middleware/validateParams');

const router = express.Router();
router.use(requireAuth);
router.get('/', listMonitors);
router.post('/', validateBody(createMonitorSchema), createMonitor);
router.get('/:id/checks', validateObjectId, validateQuery(checkQuerySchema), getMonitorChecks);
router.post('/:id/check', validateObjectId, checkMonitor);
router.get('/:id', validateObjectId, getMonitor);
router.patch('/:id', validateObjectId, validateBody(updateMonitorSchema), updateMonitor);
router.delete('/:id', validateObjectId, deleteMonitor);

module.exports = router;
