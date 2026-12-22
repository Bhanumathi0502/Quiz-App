const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const { ROLES } = require('@quizmaster/shared');

describe('Phase 1: Authentication & RBAC API', () => {
  it('registers a student, logs in, fetches /users/me, and rotates refresh token', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Student',
      email: 'alice@example.com',
      password: 'Password123',
      role: ROLES.STUDENT,
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.user.email).toBe('alice@example.com');
    expect(regRes.body.user.role).toBe('student');
    expect(regRes.body.accessToken).toBeTruthy();
    expect(regRes.body.refreshToken).toBeTruthy();

    const meRes = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${regRes.body.accessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.name).toBe('Alice Student');

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: regRes.body.refreshToken });

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toBeTruthy();
    expect(refreshRes.body.refreshToken).not.toBe(regRes.body.refreshToken);

    // Old refresh token must be rejected after rotation
    const reusedRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: regRes.body.refreshToken });

    expect(reusedRes.status).toBe(401);
  });

  it('prevents self-registration as admin', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Fake Admin',
      email: 'fakeadmin@example.com',
      password: 'Password123',
      role: ROLES.ADMIN,
    });

    expect(res.status).toBe(400);
  });

  it('enforces RBAC on /admin/users (denies student, allows admin)', async () => {
    const studentRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Bob Student',
      email: 'bob@example.com',
      password: 'Password123',
      role: ROLES.STUDENT,
    });

    const deniedRes = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${studentRes.body.accessToken}`);

    expect(deniedRes.status).toBe(403);

    const passwordHash = await bcrypt.hash('AdminPass123', 12);
    await User.create({
      name: 'Super Admin',
      email: 'admin@example.com',
      passwordHash,
      role: ROLES.ADMIN,
    });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@example.com',
      password: 'AdminPass123',
    });

    expect(adminLogin.status).toBe(200);

    const allowedRes = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${adminLogin.body.accessToken}`);

    expect(allowedRes.status).toBe(200);
    expect(allowedRes.body.users.length).toBe(2);
  });
});
