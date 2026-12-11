import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-tests';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { default: app } = await import('../src/app.js');
let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '7.0.24' } });
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('registers, authenticates, scopes, and manages applications', async () => {
  const register = await request(app).post('/api/auth/register').send({
    name: 'Jordan Student',
    email: 'JORDAN@example.com',
    password: 'strong-password',
  });
  assert.equal(register.status, 201);
  assert.equal(register.body.user.email, 'jordan@example.com');
  assert.ok(register.body.token);

  const login = await request(app).post('/api/auth/login').send({
    email: 'jordan@example.com',
    password: 'strong-password',
  });
  assert.equal(login.status, 200);
  const token = login.body.token;

  const unauthorized = await request(app).get('/api/applications');
  assert.equal(unauthorized.status, 401);

  const timezoneOffset = new Date().getTimezoneOffset();
  const localNow = new Date(Date.now() - timezoneOffset * 60_000);
  const deadline = new Date(Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate()));
  deadline.setUTCDate(deadline.getUTCDate() + 7);
  const created = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${token}`)
    .send({
      company: 'Northstar',
      role: 'Product Intern',
      deadline: deadline.toISOString().slice(0, 10),
      notes: 'Follow up Friday',
    });
  assert.equal(created.status, 201);
  const applicationId = created.body.application._id;

  const stats = await request(app)
    .get(`/api/applications/stats?timezoneOffset=${timezoneOffset}`)
    .set('Authorization', `Bearer ${token}`);
  assert.deepEqual(stats.body, {
    total: 1,
    dueSoon: 1,
    counts: { Applied: 1, Interview: 0, Offer: 0, Rejected: 0 },
  });

  const invalidTimeZone = await request(app)
    .get('/api/applications/stats?timezoneOffset=900')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(invalidTimeZone.status, 400);

  const updated = await request(app)
    .patch(`/api/applications/${applicationId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ status: 'Interview' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.application.status, 'Interview');

  const filtered = await request(app)
    .get('/api/applications?status=Interview')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(filtered.body.applications.length, 1);

  const secondUser = await request(app).post('/api/auth/register').send({
    name: 'Another Student',
    email: 'another@example.com',
    password: 'another-password',
  });
  const crossAccount = await request(app)
    .get('/api/applications')
    .set('Authorization', `Bearer ${secondUser.body.token}`);
  assert.deepEqual(crossAccount.body.applications, []);

  const inaccessible = await request(app)
    .delete(`/api/applications/${applicationId}`)
    .set('Authorization', `Bearer ${secondUser.body.token}`);
  assert.equal(inaccessible.status, 404);

  const removed = await request(app)
    .delete(`/api/applications/${applicationId}`)
    .set('Authorization', `Bearer ${token}`);
  assert.equal(removed.status, 204);
});

test('rejects invalid registration and application data', async () => {
  const malformedJson = await request(app)
    .post('/api/auth/register')
    .set('Content-Type', 'application/json')
    .send('{');
  assert.equal(malformedJson.status, 400);

  const nullBody = await request(app)
    .post('/api/auth/register')
    .set('Content-Type', 'application/json')
    .send('null');
  assert.equal(nullBody.status, 400);

  const registration = await request(app).post('/api/auth/register').send({
    name: 'A',
    email: 'not-an-email',
    password: 'short',
  });
  assert.equal(registration.status, 400);

  const oversizedPassword = await request(app).post('/api/auth/register').send({
    name: 'Morgan Student',
    email: 'morgan@example.com',
    password: 'é'.repeat(37),
  });
  assert.equal(oversizedPassword.status, 400);

  const login = await request(app).post('/api/auth/login').send({
    email: 'jordan@example.com',
    password: 'wrong-password',
  });
  assert.equal(login.status, 401);

  const user = await request(app).post('/api/auth/register').send({
    name: 'Casey Student',
    email: 'casey@example.com',
    password: 'casey-password',
  });
  const invalidApplication = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${user.body.token}`)
    .send({ company: 'Acme', role: '', status: 'Pending' });
  assert.equal(invalidApplication.status, 400);

  const invalidDeadline = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${user.body.token}`)
    .send({ company: 'Acme', role: 'Engineer', deadline: '2025-02-30' });
  assert.equal(invalidDeadline.status, 400);
});
