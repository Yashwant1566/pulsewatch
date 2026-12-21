const dns = require('node:dns').promises;
const net = require('node:net');
const CheckResult = require('../models/CheckResult');
const Monitor = require('../models/Monitor');
const Incident = require('../models/Incident');
const env = require('../config/env');
const HttpError = require('../errors/HttpError');
const { openIncident, resolveIncident } = require('./incidentService');

const activeChecks = new Set();
const MAX_REDIRECTS = 3;

function isPrivateIpv4(address) {
  const octets = address.split('.').map(Number);
  const first24 = `${octets[0]}.${octets[1]}.${octets[2]}`;
  return octets[0] === 0 || octets[0] === 10 || octets[0] === 127
    || (octets[0] === 169 && octets[1] === 254)
    || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
    || (octets[0] === 192 && octets[1] === 0 && octets[2] === 0)
    || (octets[0] === 192 && octets[1] === 168)
    || first24 === '192.0.2' || first24 === '198.51.100' || first24 === '203.0.113'
    || (octets[0] === 198 && (octets[1] === 18 || octets[1] === 19))
    || (octets[0] === 100 && octets[1] >= 64 && octets[1] <= 127)
    || octets[0] >= 224;
}

function isPrivateAddress(address) {
  if (net.isIPv4(address)) return isPrivateIpv4(address);
  if (!net.isIPv6(address)) return true;
  const normalized = address.toLowerCase().split('%')[0];
  if (normalized.startsWith('::ffff:')) return isPrivateAddress(normalized.slice(7));
  return normalized === '::' || normalized === '::1'
    || normalized.startsWith('fc') || normalized.startsWith('fd')
    || /^fe[89ab]/.test(normalized) || /^fec[0-9a-f]/.test(normalized)
    || normalized.startsWith('ff') || normalized.startsWith('64:ff9b:')
    || normalized.startsWith('2001:db8:');
}

async function validateTarget(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('Invalid monitor URL');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Only public HTTP and HTTPS URLs are allowed');
  }
  if (env.ALLOW_PRIVATE_TARGETS) return url;

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Private network targets are not allowed');
  }

  if (net.isIP(hostname)) {
    if (isPrivateAddress(hostname)) throw new Error('Private network targets are not allowed');
    return url;
  }

  const addresses = await dns.lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error('Private network targets are not allowed');
  }
  return url;
}

async function ping(rawUrl) {
  let url = await validateTarget(rawUrl);
  const startedAt = Date.now();

  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      headers: { 'user-agent': 'PulseWatch-Uptime-Monitor/1.0', accept: '*/*' },
      signal: AbortSignal.timeout(env.CHECK_TIMEOUT_MS),
    });
    const responseTimeMs = Date.now() - startedAt;
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      await response.body?.cancel();
      if (!location || redirects === MAX_REDIRECTS) {
        return { statusCode: response.status, responseTimeMs, success: false };
      }
      url = await validateTarget(new URL(location, url).toString());
      continue;
    }
    await response.body?.cancel();
    return { statusCode: response.status, responseTimeMs, success: response.status >= 200 && response.status < 400 };
  }
  return { statusCode: null, responseTimeMs: Date.now() - startedAt, success: false };
}

async function performCheck(monitorId, ownerId, { allowInactive = false } = {}) {
  const lock = monitorId.toString();
  if (activeChecks.has(lock)) throw new HttpError(409, 'CHECK_IN_PROGRESS', 'A check for this monitor is already in progress');
  activeChecks.add(lock);

  try {
    const monitor = await Monitor.findOne({ _id: monitorId, owner: ownerId });
    if (!monitor) throw new HttpError(404, 'MONITOR_NOT_FOUND', 'Monitor not found');
    if (!monitor.isActive && !allowInactive) throw new HttpError(409, 'MONITOR_PAUSED', 'Resume this monitor before checking it');

    let outcome;
    const requestStartedAt = Date.now();
    try {
      outcome = await ping(monitor.url);
    } catch (error) {
      outcome = { statusCode: null, responseTimeMs: Date.now() - requestStartedAt, success: false };
      outcome.error = error.message;
    }

    const checkedAt = new Date();
    const check = await CheckResult.create({ monitor: monitor._id, ...outcome, checkedAt });
    const updated = await Monitor.findByIdAndUpdate(
      monitor._id,
      {
        $set: { lastCheckedAt: checkedAt, consecutiveFailures: outcome.success ? 0 : monitor.consecutiveFailures + 1 },
      },
      { returnDocument: 'after' },
    );

    if (outcome.success) {
      const open = await Incident.findOne({ monitor: monitor._id, status: 'open' }).sort({ openedAt: -1 });
      if (open) {
        await resolveIncident(updated, checkedAt, open.openedAt);
      }
    } else if (updated.consecutiveFailures >= 3) {
      const failureWindow = await CheckResult.find({ monitor: monitor._id, success: false })
        .sort({ checkedAt: -1 })
        .limit(3)
        .select('checkedAt')
        .lean();
      await openIncident(updated, failureWindow.at(-1)?.checkedAt || checkedAt);
    }

    return { check, monitor: updated };
  } finally {
    activeChecks.delete(lock);
  }
}

async function runDueChecks(now = new Date()) {
  const monitors = await Monitor.find({ isActive: true }).lean();
  const due = monitors.filter((monitor) => !monitor.lastCheckedAt
    || now.getTime() - new Date(monitor.lastCheckedAt).getTime() >= monitor.intervalMinutes * 60_000);
  const results = [];
  for (const monitor of due) {
    try {
      results.push(await performCheck(monitor._id, monitor.owner));
    } catch (error) {
      if (error.code !== 'CHECK_IN_PROGRESS') console.error(`Scheduled check failed for ${monitor._id}:`, error.message);
    }
  }
  return results;
}

module.exports = { performCheck, ping, runDueChecks };
