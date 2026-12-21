process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'pulsewatch-test-secret-that-is-at-least-32-characters';
process.env.JWT_EXPIRES_IN = '7d';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.ALLOW_PRIVATE_TARGETS = 'true';
