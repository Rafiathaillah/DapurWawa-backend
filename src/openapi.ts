import { z } from 'zod';
import { createDocument } from 'zod-openapi';
import { credentials, registration } from './validations/auth.validation';
import { recordRecentlyViewedSchema } from './validations/home.validation';

const errorResponse = z.object({ error: z.string() }).meta({ id: 'ErrorResponse' });

const userResponse = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  email: z.email(),
  bio: z.string().nullable(),
  createdAt: z.iso.datetime(),
}).meta({ id: 'User' });

const authResponse = z.object({
  accessToken: z.string(),
  user: userResponse,
}).meta({ id: 'AuthResponse' });

const recipeStepResponse = z.object({
  stepNumber: z.number().int().positive(),
  instruction: z.string(),
}).meta({ id: 'RecipeStep' });

const ingredientResponse = z.object({
  name: z.string(),
  measure: z.string(),
}).meta({ id: 'Ingredient' });

const recipeResponse = z.object({
  id: z.number().int().positive(),
  userId: z.number().int().positive().nullable(),
  mealdbId: z.string().nullable(),
  category: z.string().nullable(),
  name: z.string(),
  imageUrl: z.string().nullable(),
  area: z.string().nullable(),
  cookTimeMinutes: z.number().int().nullable(),
  servings: z.number().int().nullable(),
  videoUrl: z.string().nullable(),
  isPublic: z.boolean(),
  steps: z.array(recipeStepResponse),
  ingredients: z.array(ingredientResponse),
  createdAt: z.iso.datetime(),
}).meta({ id: 'Recipe' });

const recentlyViewedResponse = z.object({
  viewedAt: z.iso.datetime(),
  recipe: recipeResponse,
}).meta({ id: 'RecentlyViewed' });

const categoryResponse = z.object({
  id: z.number().int().positive(),
  name: z.string(),
}).meta({ id: 'Category' });

const homeDashboardResponse = z.object({
  user: userResponse,
  todayRecipe: recipeResponse.nullable(),
  recentlyViewed: z.array(recentlyViewedResponse),
}).meta({ id: 'HomeDashboard' });

const json = (schema: z.ZodType, description: string) => ({
  description,
  content: { 'application/json': { schema } },
});
const error = (description: string) => json(errorResponse, description);
const body = (schema: z.ZodType) => ({ required: true, content: { 'application/json': { schema } } });
const secured = [{ bearerAuth: [] }];
const unauthorized = error('Missing, invalid, or expired access token');

export const openApiDocument = createDocument({
  openapi: '3.1.0',
  info: {
    title: 'DapurWawa Home & Recipe API',
    version: '1.0.0',
    description:
      'Backend API for DapurWawa (Home Screen & Recipe Detail). Proxies and caches TheMealDB recipes in PostgreSQL so Android clients never call TheMealDB directly.',
  },
  tags: [{ name: 'Auth' }, { name: 'Home' }, { name: 'Recipes' }, { name: 'Categories' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        requestBody: body(registration),
        responses: {
          201: json(authResponse, 'Account created'),
          400: error('Invalid input'),
          409: error('Email is already registered'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in',
        requestBody: body(credentials),
        responses: {
          200: json(authResponse, 'Logged in'),
          400: error('Invalid input'),
          401: error('Invalid email or password'),
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current user profile',
        security: secured,
        responses: {
          200: json(userResponse, 'User profile'),
          401: unauthorized,
          404: error('User not found'),
        },
      },
    },
    '/home': {
      get: {
        tags: ['Home'],
        summary: 'Get Home dashboard (profile, today recipe idea, recently viewed)',
        security: secured,
        responses: {
          200: json(homeDashboardResponse, 'Home screen data'),
          401: unauthorized,
        },
      },
    },
    '/home/recently-viewed': {
      get: {
        tags: ['Home'],
        summary: 'List recently viewed recipes (up to 10)',
        security: secured,
        responses: {
          200: json(z.array(recentlyViewedResponse), 'Recently viewed recipes'),
          401: unauthorized,
        },
      },
      post: {
        tags: ['Home'],
        summary: 'Record a recipe as recently viewed',
        security: secured,
        requestBody: body(recordRecentlyViewedSchema),
        responses: {
          201: json(recentlyViewedResponse, 'Recently viewed recorded'),
          400: error('Invalid input'),
          401: unauthorized,
          404: error('Recipe not found'),
        },
      },
    },
    '/home/recently-viewed/{recipeId}': {
      delete: {
        tags: ['Home'],
        summary: 'Remove a recipe from recently viewed history',
        security: secured,
        requestParams: {
          path: z.object({ recipeId: z.coerce.number().int().positive() }),
        },
        responses: {
          204: { description: 'Removed from history' },
          400: error('recipeId must be a positive integer'),
          401: unauthorized,
          404: error('Resource not found'),
        },
      },
    },
    '/recipes/today': {
      get: {
        tags: ['Recipes'],
        summary: 'Get or shuffle today cooking idea (proxied & cached from TheMealDB)',
        security: secured,
        requestParams: {
          query: z.object({ excludeId: z.coerce.number().int().positive().optional() }),
        },
        responses: {
          200: json(recipeResponse, 'Today cooking idea'),
          400: error('Invalid excludeId'),
          401: unauthorized,
          404: error('No recipe available'),
        },
      },
    },
    '/recipes/{id}': {
      get: {
        tags: ['Recipes'],
        summary: 'Get recipe detail by local ID or TheMealDB ID',
        security: secured,
        requestParams: {
          path: z.object({ id: z.string().min(1) }),
        },
        responses: {
          200: json(recipeResponse, 'Recipe detail'),
          401: unauthorized,
          404: error('Recipe not found'),
        },
      },
    },
    '/categories': {
      get: {
        tags: ['Categories'],
        summary: 'List recipe categories',
        security: secured,
        responses: {
          200: json(z.array(categoryResponse), 'Categories'),
          401: unauthorized,
        },
      },
    },
  },
});
