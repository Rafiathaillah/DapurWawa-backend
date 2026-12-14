import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { Prisma } from '@prisma/client';
import app from '../src/app';
import { authService } from '../src/services/auth.service';
import { homeService } from '../src/services/home.service';
import { recipeService } from '../src/services/recipe.service';
import { mapRawMeal } from '../src/services/mealdb.service';

process.env.JWT_SECRET = 'test-secret';
const userId = 1;
const token = authService.token(userId);
const authorization = `Bearer ${token}`;

const sampleRecipe = {
  id: 10,
  userId: null,
  mealdbId: '52772',
  categoryId: 2,
  name: 'Teriyaki Chicken Casserole',
  imageUrl: 'https://www.themealdb.com/images/media/meals/wvpsxx1468256321.jpg',
  area: 'Japanese',
  cookTimeMinutes: null,
  servings: null,
  videoUrl: 'https://www.youtube.com/watch?v=4aZr5hZXP_s',
  isPublic: true,
  createdAt: new Date('2026-12-15T00:00:00.000Z'),
  category: { id: 2, name: 'Chicken' },
  steps: [
    { id: 1, recipeId: 10, stepNumber: 1, instruction: 'Preheat oven to 350 degrees F.' },
    { id: 2, recipeId: 10, stepNumber: 2, instruction: 'Cook chicken and glaze with teriyaki sauce.' },
  ],
  ingredients: [
    { name: 'soy sauce', measure: '3/4 cup' },
    { name: 'chicken breasts', measure: '2' },
  ],
};

test('home, recipe, and category endpoints work and validate input', async function testHomeAndRecipes(t) {
  t.mock.method(recipeService, 'getTodayIdea', async function getTodayIdea() {
    return sampleRecipe;
  });
  t.mock.method(recipeService, 'getById', async function getById(id) {
    if (id === '10' || id === '52772') {
      return sampleRecipe;
    }
    return null;
  });
  t.mock.method(recipeService, 'listCategories', async function listCategories() {
    return [{ id: 2, name: 'Chicken' }];
  });
  t.mock.method(homeService, 'getDashboard', async function getDashboard() {
    return {
      user: {
        id: userId,
        name: 'Rafi',
        email: 'rafi@example.com',
        passwordHash: 'hashed',
        bio: null,
        createdAt: new Date('2026-12-15T00:00:00.000Z'),
      },
      todayRecipe: sampleRecipe,
      recentlyViewed: [
        {
          userId,
          recipeId: 10,
          viewedAt: new Date('2026-12-15T01:00:00.000Z'),
          recipe: sampleRecipe,
        },
      ],
    };
  });
  t.mock.method(homeService, 'getRecentlyViewed', async function getRecentlyViewed() {
    return [
      {
        userId,
        recipeId: 10,
        viewedAt: new Date('2026-12-15T01:00:00.000Z'),
        recipe: sampleRecipe,
      },
    ];
  });
  t.mock.method(homeService, 'recordRecentlyViewed', async function recordRecentlyViewed(_uid, input) {
    if (input.recipeId === 10 || input.mealdbId === '52772') {
      return {
        userId,
        recipeId: 10,
        viewedAt: new Date('2026-12-15T01:30:00.000Z'),
        recipe: sampleRecipe,
      };
    }
    return null;
  });
  t.mock.method(homeService, 'removeRecentlyViewed', async function removeRecentlyViewed(_uid, recipeId) {
    if (recipeId !== 10) {
      throw new Prisma.PrismaClientKnownRequestError('missing', { code: 'P2025', clientVersion: 'test' });
    }
    return { userId, recipeId, viewedAt: new Date() };
  });

  // Unauthenticated access blocked
  assert.equal((await request(app).get('/home')).status, 401);
  assert.equal((await request(app).get('/recipes/today')).status, 401);

  // Home dashboard
  const homeRes = await request(app).get('/home').set('Authorization', authorization);
  assert.equal(homeRes.status, 200);
  assert.equal(homeRes.body.user.name, 'Rafi');
  assert.equal(homeRes.body.todayRecipe.name, 'Teriyaki Chicken Casserole');
  assert.equal(homeRes.body.recentlyViewed.length, 1);

  // Today recipe idea
  const todayRes = await request(app).get('/recipes/today?excludeId=5').set('Authorization', authorization);
  assert.equal(todayRes.status, 200);
  assert.equal(todayRes.body.mealdbId, '52772');
  assert.equal(todayRes.body.steps.length, 2);
  assert.equal(todayRes.body.ingredients.length, 2);

  // Bad excludeId
  assert.equal((await request(app).get('/recipes/today?excludeId=abc').set('Authorization', authorization)).status, 400);

  // Recipe detail by local id and MealDB id
  assert.equal((await request(app).get('/recipes/10').set('Authorization', authorization)).status, 200);
  assert.equal((await request(app).get('/recipes/52772').set('Authorization', authorization)).status, 200);
  assert.equal((await request(app).get('/recipes/999999').set('Authorization', authorization)).status, 404);

  // Categories
  const catRes = await request(app).get('/categories').set('Authorization', authorization);
  assert.equal(catRes.status, 200);
  assert.deepEqual(catRes.body, [{ id: 2, name: 'Chicken' }]);

  // Recently viewed CRUD
  const rvList = await request(app).get('/home/recently-viewed').set('Authorization', authorization);
  assert.equal(rvList.status, 200);
  assert.equal(rvList.body.length, 1);

  const rvPost = await request(app).post('/home/recently-viewed').set('Authorization', authorization).send({ recipeId: 10 });
  assert.equal(rvPost.status, 201);

  assert.equal((await request(app).post('/home/recently-viewed').set('Authorization', authorization).send({})).status, 400);
  assert.equal((await request(app).post('/home/recently-viewed').set('Authorization', authorization).send({ recipeId: 999 })).status, 404);

  assert.equal((await request(app).delete('/home/recently-viewed/10').set('Authorization', authorization)).status, 204);
  assert.equal((await request(app).delete('/home/recently-viewed/999').set('Authorization', authorization)).status, 404);
  assert.equal((await request(app).delete('/home/recently-viewed/abc').set('Authorization', authorization)).status, 400);
});

test('mapRawMeal maps TheMealDB payload cleanly', function testMapRawMeal() {
  const mapped = mapRawMeal({
    idMeal: '52772',
    strMeal: 'Teriyaki Chicken',
    strCategory: 'Chicken',
    strArea: 'Japanese',
    strInstructions: '1. Preheat oven.\r\n2. Bake chicken.',
    strMealThumb: 'https://example.com/img.jpg',
    strYoutube: 'https://youtube.com/watch?v=123',
    strIngredient1: 'Chicken',
    strMeasure1: '500g',
    strIngredient2: '',
    strMeasure2: '',
  });
  assert.ok(mapped);
  assert.equal(mapped.mealdbId, '52772');
  assert.deepEqual(mapped.steps, ['Preheat oven.', 'Bake chicken.']);
  assert.deepEqual(mapped.ingredients, [{ name: 'Chicken', measure: '500g' }]);
});
