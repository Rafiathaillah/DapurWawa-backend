import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { toUserResponse } from '../models/auth.response';
import { ErrorResponse } from '../models/error.response';
import { toRecentlyViewedResponse, toRecipeResponse } from '../models/recipe.response';
import { homeService } from '../services/home.service';
import { emptyBody, recordRecentlyViewedSchema } from '../validations/home.validation';

export async function getDashboard(req: Request, res: Response, next: NextFunction) {
  const body = emptyBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: z.prettifyError(body.error) } satisfies ErrorResponse);
  }
  try {
    const dashboard = await homeService.getDashboard(res.locals.userId);
    if (!dashboard.user) {
      return res.status(404).json({ error: 'User not found' } satisfies ErrorResponse);
    }
    return res.json({
      user: toUserResponse(dashboard.user),
      todayRecipe: dashboard.todayRecipe ? toRecipeResponse(dashboard.todayRecipe) : null,
      recentlyViewed: dashboard.recentlyViewed.map(toRecentlyViewedResponse),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listRecentlyViewed(req: Request, res: Response, next: NextFunction) {
  const body = emptyBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: z.prettifyError(body.error) } satisfies ErrorResponse);
  }
  try {
    const items = await homeService.getRecentlyViewed(res.locals.userId);
    return res.json(items.map(toRecentlyViewedResponse));
  } catch (error) {
    return next(error);
  }
}

export async function recordRecentlyViewed(req: Request, res: Response, next: NextFunction) {
  const input = recordRecentlyViewedSchema.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({ error: z.prettifyError(input.error) } satisfies ErrorResponse);
  }
  try {
    const entry = await homeService.recordRecentlyViewed(res.locals.userId, input.data);
    if (!entry) {
      return res.status(404).json({ error: 'Recipe not found' } satisfies ErrorResponse);
    }
    return res.status(201).json(toRecentlyViewedResponse(entry));
  } catch (error) {
    return next(error);
  }
}

export async function removeRecentlyViewed(req: Request, res: Response, next: NextFunction) {
  const body = emptyBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: z.prettifyError(body.error) } satisfies ErrorResponse);
  }
  const recipeId = z.coerce.number().int().positive().safeParse(req.params.recipeId);
  if (!recipeId.success) {
    return res.status(400).json({ error: 'recipeId must be a positive integer' } satisfies ErrorResponse);
  }
  try {
    await homeService.removeRecentlyViewed(res.locals.userId, recipeId.data);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}
