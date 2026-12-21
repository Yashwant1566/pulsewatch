const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const User = require('../src/models/User');
const Monitor = require('../src/models/Monitor');
const CheckResult = require('../src/models/CheckResult');
const Incident = require('../src/models/Incident');
const AlertChannel = require('../src/models/AlertChannel');
const { performCheck } = require('../src/services/monitoringService');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDatabase(mongoServer.getUri());
  await Promise.all([User.init(), Monitor.init(), CheckResult.init(), Incident.init(), AlertChannel.init()]);
});

afterEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Monitor.deleteMany({}),
    CheckResult.deleteMany({}),
    Incident.deleteMany({}),
    AlertChannel.deleteMany({}),
  ]);
});

afterAll(async () => {
  await disconnectDatabase();
  await mongoServer?.stop();
});

let fetchSpy;

beforeEach(() => {
  fetchSpy = jest.spyOn(global, 'fetch');
});

afterEach(() => {
  fetchSpy.mockRestore();
});

async function createSession(email = 'monitoring@example.com') {
  const response = await request(app)
    .post('/api/v1/auth/register')
    .send({ email, password: 'a-strong-test-password' });
  if (response.status !== 201) throw new Error(`Registration failed (${response.status}): ${JSON.stringify(response.body)}`);
  return { cookie: response.headers['set-cookie'][0].split(';')[0], userId: response.body.user.id };
}

describe('monitor API and incident automation', () => {
  test('creates owner-scoped monitors, runs checks, opens after three failures, then resolves on recovery', async () => {
    const session = await createSession();
    const created = await request(app)
      .post('/api/v1/monitors')
      .set('Cookie', session.cookie)
      .send({ name: 'Demo service', url: 'https://demo.example.test/health', intervalMinutes: 1, visibility: 'public' });

    expect(created.status).toBe(201);
    const monitorId = created.body.monitor.id;
    fetchSpy.mockImplementation(async () => new Response('unavailable', { status: 503 }));
    await performCheck(monitorId, session.userId);
    await performCheck(monitorId, session.userId);
    expect(await Incident.countDocuments({ monitor: monitorId, status: 'open' })).toBe(0);
    await performCheck(monitorId, session.userId);
    expect(await Incident.countDocuments({ monitor: monitorId, status: 'open' })).toBe(1);

    fetchSpy.mockImplementation(async () => new Response('ok', { status: 200 }));
    await performCheck(monitorId, session.userId);
    const incident = await Incident.findOne({ monitor: monitorId });
    expect(incident.status).toBe('resolved');
    expect(incident.resolvedAt).toBeInstanceOf(Date);
    expect(incident.downtimeSeconds).toBeGreaterThanOrEqual(0);

    const checks = await request(app).get(`/api/v1/monitors/${monitorId}/checks`).set('Cookie', session.cookie);
    expect(checks.status).toBe(200);
    expect(checks.body.checks).toHaveLength(4);
  });

  test('rejects monitor access from another account', async () => {
    const owner = await createSession('owner@example.com');
    const other = await createSession('other@example.com');
    const monitor = await Monitor.create({ owner: owner.userId, name: 'Private service', url: 'https://example.test' });
    const response = await request(app).get(`/api/v1/monitors/${monitor._id}`).set('Cookie', other.cookie);
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('MONITOR_NOT_FOUND');
  });
});
