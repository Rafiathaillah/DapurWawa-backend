import { z } from 'zod';

export const emptyBody = z.object({}).strict().optional();

export const recordRecentlyViewedSchema = z.object({
  recipeId: z.number().int().positive().optional(),
  mealdbId: z.string().trim().min(1).optional(),
}).strict().refine(
  (data) => data.recipeId !== undefined || data.mealdbId !== undefined,
  'Either recipeId or mealdbId is required',
);
