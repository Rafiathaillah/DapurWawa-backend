import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { ErrorResponse } from '../models/error.response';
import { toCategoryResponse, toRecipeResponse } from '../models/recipe.response';
import { recipeService } from '../services/recipe.service';
import { emptyBody } from '../validations/home.validation';

export async function getTodayIdea(req: Request, res: Response, next: NextFunction) {
  const body = emptyBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: z.prettifyError(body.error) } satisfies ErrorResponse);
  }
  let excludeId: number | undefined;
  if (req.query.excludeId !== undefined) {
    const parsed = z.coerce.number().int().positive().safeParse(req.query.excludeId);
    if (!parsed.success) {
      return res.status(400).json({ error: 'excludeId must be a positive integer' } satisfies ErrorResponse);
    }
    excludeId = parsed.data;
  }
  try {
    const recipe = await recipeService.getTodayIdea(excludeId);
    if (!recipe) {
      return res.status(404).json({ error: 'No recipe available' } satisfies ErrorResponse);
    }
    return res.json(toRecipeResponse(recipe));
  } catch (error) {
    return next(error);
  }
}

export async function getRecipeDetail(req: Request, res: Response, next: NextFunction) {
  const body = emptyBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: z.prettifyError(body.error) } satisfies ErrorResponse);
  }
  const rawId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
  if (!rawId) {
    return res.status(400).json({ error: 'Recipe id is required' } satisfies ErrorResponse);
  }
  try {
    const recipe = await recipeService.getById(rawId);
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' } satisfies ErrorResponse);
    }
    return res.json(toRecipeResponse(recipe));
  } catch (error) {
    return next(error);
  }
}

export async function listCategories(req: Request, res: Response, next: NextFunction) {
  const body = emptyBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: z.prettifyError(body.error) } satisfies ErrorResponse);
  }
  try {
    const categories = await recipeService.listCategories();
    return res.json(categories.map(toCategoryResponse));
  } catch (error) {
    return next(error);
  }
}
