const { z } = require('zod');

const monitorShape = {
  name: z.string().trim().min(1).max(100),
  url: z.string().trim().url().max(2048)
    .refine((value) => ['http:', 'https:'].includes(new URL(value).protocol), 'URL must use http or https')
    .refine((value) => { const url = new URL(value); return !url.username && !url.password; }, 'URLs must not include credentials'),
  intervalMinutes: z.coerce.number().int().refine((value) => [1, 5, 10, 15, 30, 60].includes(value), 'Choose a supported check interval'),
  visibility: z.enum(['private', 'public']).default('private'),
  isActive: z.boolean().optional(),
};

const createMonitorSchema = z.object({ ...monitorShape, intervalMinutes: monitorShape.intervalMinutes.default(5) }).strict();
const updateMonitorSchema = z.object(monitorShape).partial().strict().refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');
const checkQuerySchema = z.object({ limit: z.coerce.number().int().min(1).max(500).default(120) });

module.exports = { checkQuerySchema, createMonitorSchema, updateMonitorSchema };
