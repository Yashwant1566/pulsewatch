const AlertChannel = require('../models/AlertChannel');
const HttpError = require('../errors/HttpError');

async function listAlerts(req, res) {
  const channels = await AlertChannel.find({ owner: req.user._id }).sort({ createdAt: -1 });
  return res.json({ channels });
}

async function createAlert(req, res) {
  const channel = await AlertChannel.create({ ...req.body, owner: req.user._id });
  return res.status(201).json({ channel });
}

async function deleteAlert(req, res) {
  const channel = await AlertChannel.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!channel) throw new HttpError(404, 'ALERT_NOT_FOUND', 'Alert channel not found');
  return res.status(204).end();
}

module.exports = { createAlert, deleteAlert, listAlerts };
