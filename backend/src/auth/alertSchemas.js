const { z } = require('zod');

const createAlertSchema = z.discriminatedUnion('type', [
  z.object({ name: z.string().trim().min(1).max(80), type: z.literal('discord'), target: z.string().url().max(2048).refine((value) => { try { return new URL(value).hostname === 'discord.com' || new URL(value).hostname.endsWith('.discord.com'); } catch { return false; } }, 'Use a Discord webhook URL') }).strict(),
  z.object({ name: z.string().trim().min(1).max(80), type: z.literal('email'), target: z.string().trim().email().max(254) }).strict(),
]);

module.exports = { createAlertSchema };
