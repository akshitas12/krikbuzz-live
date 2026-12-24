import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

const email = `test-${Date.now()}@example.com`;
const password = 'CorrectHorse123';

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

describe('authentication', () => {
  let token;

  it('signs up a fan, even if the request asks for admin', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ email, password, name: 'Test Fan', role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('FAN');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects a duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ email, password, name: 'Again' });
    expect(res.status).toBe(409);
  });

  it('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'wrong-password' });
    expect(res.status).toBe(401);
  });

  it('logs in with the right password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    token = res.body.token;
    expect(token).toBeTruthy();
  });

  it('rejects an invalid token', async () => {
    const res = await request(app).get('/api/me').set('Authorization', 'Bearer nonsense');
    expect(res.status).toBe(401);
  });

  it('blocks a fan from admin routes', async () => {
    const res = await request(app)
      .get('/api/admin/ping')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});