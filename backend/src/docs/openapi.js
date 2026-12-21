module.exports = {
  openapi: '3.0.3',
  info: { title: 'PulseWatch API', version: '1.0.0', description: 'Uptime monitoring, incident history, alerts, and public service status.' },
  servers: [{ url: '/api/v1' }],
  tags: [
    { name: 'Auth' }, { name: 'Monitors' }, { name: 'Incidents' }, { name: 'Alerts' }, { name: 'Public status' },
  ],
  components: {
    securitySchemes: { pulsewatchCookie: { type: 'apiKey', in: 'cookie', name: 'pulsewatch_token' } },
    schemas: {
      Error: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, details: { type: 'array', items: { type: 'object' } } }, required: ['code', 'message'] } }, required: ['error'] },
      MonitorInput: { type: 'object', required: ['name', 'url'], properties: { name: { type: 'string', maxLength: 100 }, url: { type: 'string', format: 'uri' }, intervalMinutes: { type: 'integer', enum: [1, 5, 10, 15, 30, 60], default: 5 }, visibility: { type: 'string', enum: ['private', 'public'], default: 'private' }, isActive: { type: 'boolean', default: true } } },
    },
  },
  paths: {
    '/health': { get: { tags: ['Auth'], summary: 'API health check', responses: { 200: { description: 'API is running' } } } },
    '/auth/register': { post: { tags: ['Auth'], summary: 'Create an account', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8 } } } } } }, responses: { 201: { description: 'Account created' }, 400: { description: 'Invalid input', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } } } } },
    '/auth/login': { post: { tags: ['Auth'], summary: 'Sign in', responses: { 200: { description: 'Session cookie set' }, 401: { description: 'Invalid credentials' } } } },
    '/auth/logout': { post: { tags: ['Auth'], summary: 'Sign out', responses: { 204: { description: 'Session cleared' } } } },
    '/auth/me': { get: { tags: ['Auth'], security: [{ pulsewatchCookie: [] }], summary: 'Get the current user', responses: { 200: { description: 'Current user' }, 401: { description: 'Authentication required' } } } },
    '/monitors': {
      get: { tags: ['Monitors'], security: [{ pulsewatchCookie: [] }], summary: 'List monitors with uptime summaries', responses: { 200: { description: 'Monitor list' } } },
      post: { tags: ['Monitors'], security: [{ pulsewatchCookie: [] }], summary: 'Create a monitor', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/MonitorInput' } } } }, responses: { 201: { description: 'Monitor created' }, 400: { description: 'Invalid input' } } },
    },
    '/monitors/{id}': {
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      get: { tags: ['Monitors'], security: [{ pulsewatchCookie: [] }], summary: 'Get a monitor', responses: { 200: { description: 'Monitor' }, 404: { description: 'Monitor not found' } } },
      patch: { tags: ['Monitors'], security: [{ pulsewatchCookie: [] }], summary: 'Update a monitor', responses: { 200: { description: 'Monitor updated' } } },
      delete: { tags: ['Monitors'], security: [{ pulsewatchCookie: [] }], summary: 'Delete a monitor and its history', responses: { 204: { description: 'Monitor deleted' } } },
    },
    '/monitors/{id}/check': { post: { tags: ['Monitors'], security: [{ pulsewatchCookie: [] }], summary: 'Run a check immediately', responses: { 201: { description: 'Check result' } } } },
    '/monitors/{id}/checks': { get: { tags: ['Monitors'], security: [{ pulsewatchCookie: [] }], summary: 'Get check history', parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }, { in: 'query', name: 'limit', schema: { type: 'integer', default: 120 } }], responses: { 200: { description: 'Check history' } } } },
    '/incidents': { get: { tags: ['Incidents'], security: [{ pulsewatchCookie: [] }], summary: 'List incidents', responses: { 200: { description: 'Incident history' } } } },
    '/incidents/{id}': { patch: { tags: ['Incidents'], security: [{ pulsewatchCookie: [] }], summary: 'Update incident notes', parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Incident updated' } } } },
    '/alerts': {
      get: { tags: ['Alerts'], security: [{ pulsewatchCookie: [] }], summary: 'List alert channels', responses: { 200: { description: 'Alert channels (secrets omitted)' } } },
      post: { tags: ['Alerts'], security: [{ pulsewatchCookie: [] }], summary: 'Add a Discord webhook or email recipient', responses: { 201: { description: 'Alert channel created' } } },
    },
    '/alerts/{id}': { delete: { tags: ['Alerts'], security: [{ pulsewatchCookie: [] }], summary: 'Delete an alert channel', parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }], responses: { 204: { description: 'Alert channel deleted' } } } },
    '/status/{slug}': { get: { tags: ['Public status'], summary: 'Get public monitors and incidents', parameters: [{ in: 'path', name: 'slug', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Public status page' } } } },
  },
};
