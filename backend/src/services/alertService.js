const nodemailer = require('nodemailer');
const AlertChannel = require('../models/AlertChannel');
const env = require('../config/env');

let transporter;

function getTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }
  return transporter;
}

async function sendDiscord(url, message) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ content: message }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Discord webhook returned ${response.status}`);
}

async function emitIncidentAlert(incident, monitor, event) {
  const channels = await AlertChannel.find({ owner: incident.owner, enabled: true }).select('+target');
  if (!channels.length) return;

  const isOpen = event === 'opened';
  const title = isOpen ? `Incident opened: ${monitor.name}` : `Incident resolved: ${monitor.name}`;
  const duration = isOpen ? '' : ` after ${incident.downtimeSeconds}s of downtime`;
  const message = `${title}\n${monitor.url}${duration}\nIncident: ${incident._id}`;
  const mailer = getTransporter();

  const deliveries = channels.map(async (channel) => {
    if (channel.type === 'discord') return sendDiscord(channel.target, message);
    if (channel.type === 'email' && mailer) {
      return mailer.sendMail({ from: env.SMTP_FROM, to: channel.target, subject: title, text: message });
    }
    return undefined;
  });

  const results = await Promise.allSettled(deliveries);
  results.forEach((result) => {
    if (result.status === 'rejected') console.error('Alert delivery failed:', result.reason.message);
  });
}

module.exports = { emitIncidentAlert };
