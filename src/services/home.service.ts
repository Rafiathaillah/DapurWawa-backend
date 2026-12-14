import { prisma } from '../prisma';
import { authService } from './auth.service';
import { recipeService } from './recipe.service';

const recipeInclude = {
  category: true,
  steps: {
    orderBy: { stepNumber: 'asc' as const },
  },
};

export const homeService = {
  async getDashboard(userId: number) {
    const [user, todayRecipe, recentlyViewed] = await Promise.all([
      authService.getProfile(userId),
      recipeService.getTodayIdea(),
      this.getRecentlyViewed(userId),
    ]);
    return { user, todayRecipe, recentlyViewed };
  },

  getRecentlyViewed(userId: number, limit = 10) {
    return prisma.recentlyViewed.findMany({
      where: { userId },
      orderBy: { viewedAt: 'desc' },
      take: limit,
      include: {
        recipe: {
          include: recipeInclude,
        },
      },
    });
  },

  async recordRecentlyViewed(userId: number, input: { recipeId?: number; mealdbId?: string }) {
    let targetId = input.recipeId;
    if (targetId === undefined && input.mealdbId) {
      const resolved = await recipeService.getById(input.mealdbId);
      if (!resolved) {
        return null;
      }
      targetId = resolved.id;
    }
    if (targetId === undefined) {
      return null;
    }

    const exists = await prisma.recipe.findUnique({ where: { id: targetId } });
    if (!exists) {
      return null;
    }

    return prisma.recentlyViewed.upsert({
      where: {
        userId_recipeId: { userId, recipeId: targetId },
      },
      update: {
        viewedAt: new Date(),
      },
      create: {
        userId,
        recipeId: targetId,
      },
      include: {
        recipe: {
          include: recipeInclude,
        },
      },
    });
  },

  removeRecentlyViewed(userId: number, recipeId: number) {
    return prisma.recentlyViewed.delete({
      where: {
        userId_recipeId: { userId, recipeId },
      },
    });
  },
};
