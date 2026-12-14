import { z } from 'zod';

export const credentials = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(1),
}).strict();

export const registration = credentials.extend({
  name: z.string().trim().min(1).max(100),
  password: z.string().min(9),
  bio: z.string().trim().max(500).nullable().optional(),
});
