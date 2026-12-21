const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const Monitor = require('../models/Monitor');
const HttpError = require('../errors/HttpError');
const { performCheck } = require('../services/monitoringService');

async function listMonitors(req, res) {
  const monitors = await Monitor.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
  const data = await Promise.all(monitors.map(async (monitor) => {
    const [latest, uptime, openIncident] = await Promise.all([
      CheckResult.findOne({ monitor: monitor._id }).sort({ checkedAt: -1 }).lean(),
      CheckResult.aggregate([
        { $match: { monitor: monitor._id, checkedAt: { $gte: new Date(Date.now() - 90 * 86_400_000) } } },
        { $group: { _id: null, total: { $sum: 1 }, success: { $sum: { $cond: ['$success', 1, 0] } } } },
      ]),
      Incident.findOne({ monitor: monitor._id, status: 'open' }).select('_id'),
    ]);
    const summary = uptime[0] || { total: 0, success: 0 };
    return {
      ...monitor,
      id: monitor._id.toString(),
      _id: undefined,
      uptimePercent: summary.total ? Number(((summary.success / summary.total) * 100).toFixed(2)) : null,
      lastResult: latest || null,
      currentStatus: !monitor.isActive ? 'paused' : !latest ? 'pending' : latest.success ? 'up' : 'down',
      openIncidentId: openIncident?._id || null,
    };
  }));
  return res.json({ monitors: data });
}

async function createMonitor(req, res) {
  const monitor = await Monitor.create({ ...req.body, owner: req.user._id });
  return res.status(201).json({ monitor });
}

async function getMonitor(req, res) {
  const monitor = await Monitor.findOne({ _id: req.params.id, owner: req.user._id });
  if (!monitor) throw new HttpError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
  return res.json({ monitor });
}

async function updateMonitor(req, res) {
  const monitor = await Monitor.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: req.body },
    { returnDocument: 'after', runValidators: true },
  );
  if (!monitor) throw new HttpError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
  return res.json({ monitor });
}

async function deleteMonitor(req, res) {
  const monitor = await Monitor.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!monitor) throw new HttpError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
  await Promise.all([
    CheckResult.deleteMany({ monitor: monitor._id }),
    Incident.deleteMany({ monitor: monitor._id }),
  ]);
  return res.status(204).end();
}

async function checkMonitor(req, res) {
  const result = await performCheck(req.params.id, req.user._id, { allowInactive: true });
  return res.status(201).json(result);
}

async function getMonitorChecks(req, res) {
  const monitor = await Monitor.findOne({ _id: req.params.id, owner: req.user._id }).select('_id');
  if (!monitor) throw new HttpError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
  const checks = await CheckResult.find({ monitor: monitor._id }).sort({ checkedAt: -1 }).limit(req.validatedQuery.limit);
  return res.json({ checks });
}

module.exports = { checkMonitor, createMonitor, deleteMonitor, getMonitor, getMonitorChecks, listMonitors, updateMonitor };
