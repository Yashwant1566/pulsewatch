const Incident = require('../models/Incident');
const HttpError = require('../errors/HttpError');

async function listIncidents(req, res) {
  const incidents = await Incident.find({ owner: req.user._id })
    .populate('monitor', 'name url visibility')
    .sort({ openedAt: -1 })
    .limit(200);
  return res.json({ incidents });
}

async function updateIncident(req, res) {
  const incident = await Incident.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: { notes: req.body.notes } },
    { returnDocument: 'after', runValidators: true },
  ).populate('monitor', 'name url');
  if (!incident) throw new HttpError(404, 'INCIDENT_NOT_FOUND', 'Incident not found');
  return res.json({ incident });
}

module.exports = { listIncidents, updateIncident };
