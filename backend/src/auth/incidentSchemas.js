const { z } = require('zod');

const updateIncidentSchema = z.object({ notes: z.string().trim().max(2000) }).strict();

module.exports = { updateIncidentSchema };
