const bcrypt = require('bcryptjs');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const AlertChannel = require('./models/AlertChannel');
const CheckResult = require('./models/CheckResult');
const Incident = require('./models/Incident');
const Monitor = require('./models/Monitor');
const User = require('./models/User');

async function seed() {
  await connectDatabase();
  const email = 'demo@pulsewatch.dev';
  const passwordHash = await bcrypt.hash('PulseWatch123!', 12);
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { passwordHash, isActive: true } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const previous = await Monitor.find({ owner: user._id }).select('_id');
  const previousIds = previous.map(({ _id }) => _id);
  await Promise.all([
    CheckResult.deleteMany({ monitor: { $in: previousIds } }),
    Incident.deleteMany({ monitor: { $in: previousIds } }),
    Monitor.deleteMany({ owner: user._id }),
    AlertChannel.deleteMany({ owner: user._id }),
  ]);

  const definitions = [
    { name: 'PulseWatch website', url: 'https://example.com', visibility: 'public', isActive: true },
    { name: 'GitHub API', url: 'https://api.github.com', visibility: 'public', isActive: true },
    { name: 'Internal dashboard', url: 'https://example.org', visibility: 'private', isActive: true },
  ];
  const monitors = await Monitor.insertMany(definitions.map((definition) => ({ ...definition, owner: user._id, intervalMinutes: 5 })));
  const now = Date.now();
  const history = monitors.flatMap((monitor, monitorIndex) => Array.from({ length: 18 }, (_, index) => ({
    monitor: monitor._id,
    success: monitorIndex !== 1 || index !== 11,
    statusCode: monitorIndex !== 1 || index !== 11 ? 200 : 503,
    responseTimeMs: 120 + ((index * 29 + monitorIndex * 71) % 280),
    checkedAt: new Date(now - (17 - index) * 5 * 60_000),
  })));
  await CheckResult.insertMany(history);
  await Monitor.updateMany({ _id: { $in: monitors.map(({ _id }) => _id) } }, { $set: { lastCheckedAt: new Date(now - 60_000) } });

  const incidentOpenedAt = new Date(now - 43 * 60_000);
  await Incident.create({
    monitor: monitors[1]._id,
    owner: user._id,
    status: 'resolved',
    openedAt: incidentOpenedAt,
    resolvedAt: new Date(now - 39 * 60_000),
    downtimeSeconds: 240,
    notes: 'Demo incident: upstream API returned a temporary 503 and recovered on the next check.',
  });

  console.log(`Demo account: ${email} / PulseWatch123!`);
  console.log(`Public status page: /status/${user.statusPageSlug}`);
}

seed()
  .catch((error) => { console.error('Seed failed:', error); process.exitCode = 1; })
  .finally(disconnectDatabase);
