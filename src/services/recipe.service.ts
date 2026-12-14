import { prisma } from '../prisma';
import type { RecipeWithRelations } from '../models/recipe.response';
import { mealDbService, type MealDbRecipe } from './mealdb.service';

const recipeInclude = {
  category: true,
  steps: {
    orderBy: { stepNumber: 'asc' as const },
  },
};

export const recipeService = {
  async upsertFromMealDb(meal: MealDbRecipe): Promise<RecipeWithRelations> {
    const category = meal.category
      ? await prisma.category.upsert({
          where: { name: meal.category },
          update: {},
          create: { name: meal.category },
        })
      : null;

    const saved = await prisma.$transaction(async (tx) => {
      const existing = await tx.recipe.findUnique({ where: { mealdbId: meal.mealdbId } });
      const recipe = existing
        ? await tx.recipe.update({
            where: { id: existing.id },
            data: {
              name: meal.name,
              imageUrl: meal.imageUrl,
              area: meal.area,
              videoUrl: meal.videoUrl,
              categoryId: category?.id ?? null,
            },
          })
        : await tx.recipe.create({
            data: {
              mealdbId: meal.mealdbId,
              name: meal.name,
              imageUrl: meal.imageUrl,
              area: meal.area,
              videoUrl: meal.videoUrl,
              categoryId: category?.id ?? null,
              isPublic: true,
            },
          });

      await tx.recipeStep.deleteMany({ where: { recipeId: recipe.id } });
      if (meal.steps.length > 0) {
        await tx.recipeStep.createMany({
          data: meal.steps.map((instruction, index) => ({
            recipeId: recipe.id,
            stepNumber: index + 1,
            instruction,
          })),
        });
      }

      return tx.recipe.findUniqueOrThrow({
        where: { id: recipe.id },
        include: recipeInclude,
      });
    });

    return {
      ...saved,
      ingredients: meal.ingredients,
    };
  },

  async getTodayIdea(excludeId?: number): Promise<RecipeWithRelations | null> {
    try {
      let meal = await mealDbService.getRandomMeal();
      if (meal && excludeId !== undefined) {
        const existing = await prisma.recipe.findUnique({ where: { mealdbId: meal.mealdbId } });
        if (existing?.id === excludeId) {
          const retry = await mealDbService.getRandomMeal();
          if (retry) {
            meal = retry;
          }
        }
      }
      if (meal) {
        return await this.upsertFromMealDb(meal);
      }
    } catch {
      // Fallback to cached recipes in PostgreSQL if TheMealDB is unreachable
    }

    const candidates = await prisma.recipe.findMany({
      where: {
        isPublic: true,
        ...(excludeId !== undefined ? { id: { not: excludeId } } : {}),
      },
      include: recipeInclude,
      take: 20,
    });
    if (candidates.length === 0) {
      return excludeId !== undefined
        ? prisma.recipe.findUnique({ where: { id: excludeId }, include: recipeInclude })
        : null;
    }
    return candidates[Math.floor(Math.random() * candidates.length)];
  },

  async getById(idOrMealdbId: string): Promise<RecipeWithRelations | null> {
    const numericId = /^\d+$/.test(idOrMealdbId) ? Number(idOrMealdbId) : null;

    let recipe = numericId !== null && Number.isSafeInteger(numericId) && numericId > 0
      ? await prisma.recipe.findUnique({ where: { id: numericId }, include: recipeInclude })
      : null;

    if (!recipe) {
      recipe = await prisma.recipe.findUnique({ where: { mealdbId: idOrMealdbId }, include: recipeInclude });
    }

    if (recipe) {
      if (recipe.mealdbId) {
        try {
          const remote = await mealDbService.lookupMeal(recipe.mealdbId);
          if (remote) {
            return { ...recipe, ingredients: remote.ingredients };
          }
        } catch {
          // Return cached DB recipe without remote ingredients when offline
        }
      }
      return recipe;
    }

    try {
      const remote = await mealDbService.lookupMeal(idOrMealdbId);
      if (remote) {
        return await this.upsertFromMealDb(remote);
      }
    } catch {
      return null;
    }

    return null;
  },

  async listCategories() {
    const existing = await prisma.category.findMany({ orderBy: { name: 'asc' } });
    if (existing.length > 0) {
      return existing;
    }
    try {
      const names = await mealDbService.listCategories();
      if (names.length > 0) {
        await prisma.category.createMany({
          data: names.map((name) => ({ name })),
          skipDuplicates: true,
        });
      }
    } catch {
      // Ignore remote failure and return whatever is in DB
    }
    return prisma.category.findMany({ orderBy: { name: 'asc' } });
  },
};
