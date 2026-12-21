const Incident = require('../models/Incident');
const { emitIncidentAlert } = require('./alertService');

function notifyIncident(incident, monitor, event) {
  void emitIncidentAlert(incident, monitor, event).catch((error) => {
    console.error('Unable to send incident alert:', error.message);
  });
}

async function openIncident(monitor, openedAt) {
  try {
    const incident = await Incident.create({
      monitor: monitor._id,
      owner: monitor.owner,
      status: 'open',
      openedAt,
    });
    notifyIncident(incident, monitor, 'opened');
    return incident;
  } catch (error) {
    if (error.code !== 11000) throw error;
    return Incident.findOne({ monitor: monitor._id, status: 'open' });
  }
}

async function resolveIncident(monitor, resolvedAt, openedAt) {
  const incident = await Incident.findOneAndUpdate(
    { monitor: monitor._id, status: 'open' },
    {
      $set: {
        status: 'resolved',
        resolvedAt,
        downtimeSeconds: Math.max(0, Math.floor((resolvedAt.getTime() - openedAt.getTime()) / 1000)),
      },
    },
    { returnDocument: 'after', runValidators: true },
  );

  if (incident) notifyIncident(incident, monitor, 'resolved');
  return incident;
}

module.exports = { openIncident, resolveIncident };
