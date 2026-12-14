import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { Prisma } from '@prisma/client';
import app from '../src/app';
import { authService } from '../src/services/auth.service';

process.env.JWT_SECRET = 'test-secret';

const sampleUser = {
  id: 1,
  name: 'Rafi',
  email: 'rafi@example.com',
  passwordHash: 'hashed',
  bio: null,
  createdAt: new Date('2026-12-15T00:00:00.000Z'),
};

test('auth endpoints validate input and issue tokens', async function testAuth(t) {
  t.mock.method(authService, 'register', async function register(name, email) {
    if (email === 'taken@example.com') {
      throw new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'test' });
    }
    return { ...sampleUser, name, email };
  });

  t.mock.method(authService, 'login', async function login(email, password) {
    if (email === 'rafi@example.com' && password === 'secret12345') {
      return sampleUser;
    }
    return null;
  });

  t.mock.method(authService, 'getProfile', async function getProfile(userId) {
    return userId === 1 ? sampleUser : null;
  });

  const regRes = await request(app).post('/auth/register').send({
    name: 'Rafi',
    email: 'rafi@example.com',
    password: 'secret12345',
  });
  assert.equal(regRes.status, 201);
  assert.ok(regRes.body.accessToken);
  assert.equal(regRes.body.user.email, 'rafi@example.com');

  const dupRes = await request(app).post('/auth/register').send({
    name: 'Rafi',
    email: 'taken@example.com',
    password: 'secret12345',
  });
  assert.equal(dupRes.status, 409);

  const badReg = await request(app).post('/auth/register').send({
    name: 'Rafi',
    email: 'not-an-email',
    password: 'short',
  });
  assert.equal(badReg.status, 400);

  const loginRes = await request(app).post('/auth/login').send({
    email: 'rafi@example.com',
    password: 'secret12345',
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.accessToken);

  const badLogin = await request(app).post('/auth/login').send({
    email: 'rafi@example.com',
    password: 'wrong',
  });
  assert.equal(badLogin.status, 401);

  const meRes = await request(app).get('/auth/me').set('Authorization', `Bearer ${loginRes.body.accessToken}`);
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.name, 'Rafi');

  const unauthMe = await request(app).get('/auth/me');
  assert.equal(unauthMe.status, 401);
});
