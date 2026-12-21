const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const User = require('../src/models/User');
const Monitor = require('../src/models/Monitor');
const CheckResult = require('../src/models/CheckResult');
const Incident = require('../src/models/Incident');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDatabase(mongoServer.getUri());
  await Promise.all([User.init(), Monitor.init(), CheckResult.init(), Incident.init()]);
});

afterEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Monitor.deleteMany({}),
    CheckResult.deleteMany({}),
    Incident.deleteMany({}),
  ]);
});

afterAll(async () => {
  await disconnectDatabase();
  await mongoServer?.stop();
});

describe('authentication API', () => {
  test('rejects invalid registration data with a consistent validation response', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Request data is invalid',
    });
    expect(response.body.error.details).toHaveLength(2);
    expect(await User.countDocuments()).toBe(0);
  });

  test('registers, logs in, protects the current-user route, and clears the auth cookie on logout', async () => {
    const registration = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'Monitor.Owner@example.com', password: 'a-strong-test-password' });

    expect(registration.status).toBe(201);
    expect(registration.body.user.email).toBe('monitor.owner@example.com');
    expect(registration.body.user).not.toHaveProperty('passwordHash');
    expect(registration.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(registration.headers['set-cookie'][0]).toContain('SameSite=Lax');
    expect(registration.headers['set-cookie'][0]).toContain('Path=/api/v1');
    expect(registration.headers['set-cookie'][0]).not.toContain('Secure');

    const storedUser = await User.findOne({ email: 'monitor.owner@example.com' }).select('+passwordHash');
    expect(storedUser.passwordHash).toMatch(/^\$2[aby]\$/);

    const unauthorized = await request(app).get('/api/v1/auth/me');
    expect(unauthorized.status).toBe(401);
    expect(unauthorized.body.error.code).toBe('AUTHENTICATION_REQUIRED');

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ' MONITOR.OWNER@example.com ', password: 'a-strong-test-password' });
    expect(login.status).toBe(200);
    expect(login.body.user).not.toHaveProperty('passwordHash');

    const cookie = login.headers['set-cookie'][0].split(';')[0];
    const currentUser = await request(app).get('/api/v1/auth/me').set('Cookie', cookie);
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.user.id).toBe(registration.body.user.id);

    const logout = await request(app).post('/api/v1/auth/logout').set('Cookie', cookie);
    expect(logout.status).toBe(204);
    expect(logout.headers['set-cookie'][0]).toContain('pulsewatch_token=');
    expect(logout.headers['set-cookie'][0]).toContain('HttpOnly');
  });

  test('does not reveal whether an email exists when credentials are incorrect', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'missing@example.com', password: 'a-strong-test-password' });

    expect(response.status).toBe(401);
    expect(response.body.error).toMatchObject({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect',
    });
  });

  test('rejects duplicate normalized email addresses', async () => {
    const body = { password: 'a-strong-test-password' };
    await request(app).post('/api/v1/auth/register').send({ ...body, email: 'owner@example.com' });
    const duplicate = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...body, email: ' OWNER@example.com ' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('EMAIL_IN_USE');
  });

  test('returns a consistent not-found error and applies security headers and credentialed CORS', async () => {
    const missingRoute = await request(app).get('/api/v1/not-a-route');
    expect(missingRoute.status).toBe(404);
    expect(missingRoute.body.error).toMatchObject({
      code: 'NOT_FOUND',
      message: 'Route not found',
    });

    const health = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');
    expect(health.status).toBe(200);
    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(health.headers['access-control-allow-credentials']).toBe('true');
  });

  test('formats malformed JSON as a client error', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{');

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: 'INVALID_JSON',
      message: 'Request body must contain valid JSON',
    });
  });
});

describe('model constraints and indexes', () => {
  test('normalizes user email and excludes password hashes from default queries and JSON', async () => {
    const user = new User({ email: '  OWNER@Example.com ', passwordHash: 'not-a-real-hash' });
    expect(user.email).toBe('owner@example.com');
    expect(User.schema.path('passwordHash').options.select).toBe(false);
    expect(user.toJSON()).not.toHaveProperty('passwordHash');
  });

  test('validates monitor intervals, stores future check state, and rejects non-HTTP URLs', () => {
    const owner = new mongoose.Types.ObjectId();
    const validMonitor = new Monitor({ owner, name: 'Primary site', url: 'https://example.com' });
    expect(validMonitor.consecutiveFailures).toBe(0);
    expect(validMonitor.lastCheckedAt).toBeNull();
    expect(validMonitor.validateSync()).toBeUndefined();

    const invalidMonitor = new Monitor({
      owner,
      name: 'Invalid site',
      url: 'ftp://example.com',
      intervalMinutes: 2,
    });
    const validation = invalidMonitor.validateSync();
    expect(validation.errors.url).toBeDefined();
    expect(validation.errors.intervalMinutes).toBeDefined();
  });

  test('indexes check history and expires results after 90 days', () => {
    const indexes = CheckResult.schema.indexes();
    expect(indexes).toContainEqual([{ monitor: 1, checkedAt: -1 }, {}]);
    expect(indexes).toContainEqual([
      { checkedAt: 1 },
      { expireAfterSeconds: 90 * 24 * 60 * 60 },
    ]);

    const invalidResult = new CheckResult({
      monitor: new mongoose.Types.ObjectId(),
      responseTimeMs: -1,
      success: false,
    });
    expect(invalidResult.validateSync().errors.responseTimeMs).toBeDefined();
  });

  test('validates incident timestamps and nonnegative downtime', () => {
    const refs = {
      monitor: new mongoose.Types.ObjectId(),
      owner: new mongoose.Types.ObjectId(),
    };
    const validIncident = new Incident(refs);
    expect(validIncident.validateSync()).toBeUndefined();

    const invalidIncident = new Incident({
      ...refs,
      status: 'resolved',
      downtimeSeconds: -1,
    });
    const validation = invalidIncident.validateSync();
    expect(validation.errors.resolvedAt).toBeDefined();
    expect(validation.errors.downtimeSeconds).toBeDefined();
  });
});
