import { Category, RecentlyViewed, Recipe, RecipeStep } from '@prisma/client';
import type { MealIngredient } from '../services/mealdb.service';

export interface RecipeStepResponse {
  stepNumber: number;
  instruction: string;
}

export interface RecipeResponse {
  id: number;
  userId: number | null;
  mealdbId: string | null;
  category: string | null;
  name: string;
  imageUrl: string | null;
  area: string | null;
  cookTimeMinutes: number | null;
  servings: number | null;
  videoUrl: string | null;
  isPublic: boolean;
  steps: RecipeStepResponse[];
  ingredients: MealIngredient[];
  createdAt: Date;
}

export interface RecentlyViewedResponse {
  viewedAt: Date;
  recipe: RecipeResponse;
}

export interface CategoryResponse {
  id: number;
  name: string;
}

export type RecipeWithRelations = Recipe & {
  category: Category | null;
  steps: RecipeStep[];
  ingredients?: MealIngredient[];
};

export function toRecipeResponse(recipe: RecipeWithRelations): RecipeResponse {
  return {
    id: recipe.id,
    userId: recipe.userId,
    mealdbId: recipe.mealdbId,
    category: recipe.category?.name ?? null,
    name: recipe.name,
    imageUrl: recipe.imageUrl,
    area: recipe.area,
    cookTimeMinutes: recipe.cookTimeMinutes,
    servings: recipe.servings,
    videoUrl: recipe.videoUrl,
    isPublic: recipe.isPublic,
    steps: recipe.steps.map((step) => ({
      stepNumber: step.stepNumber,
      instruction: step.instruction,
    })),
    ingredients: recipe.ingredients ?? [],
    createdAt: recipe.createdAt,
  };
}

export function toRecentlyViewedResponse(
  entry: RecentlyViewed & { recipe: RecipeWithRelations },
): RecentlyViewedResponse {
  return {
    viewedAt: entry.viewedAt,
    recipe: toRecipeResponse(entry.recipe),
  };
}

export function toCategoryResponse(category: Category): CategoryResponse {
  return {
    id: category.id,
    name: category.name,
  };
}
