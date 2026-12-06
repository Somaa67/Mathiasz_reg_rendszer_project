const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
process.env.JWT_SECRET = 'test-secret-only-not-for-production';
let results = [], writes = [], locks = 0;
function query() {
  const chain = { then(resolve, reject) { return Promise.resolve(results.shift() || []).then(resolve, reject); } };
  for (const method of ['from', 'where', 'innerJoin', 'orderBy']) chain[method] = () => chain;
  chain.for = () => { locks++; return chain; };
  return chain;
}
const fakeDb = {
  select: query,
  transaction: async work => work(fakeDb),
  insert: table => ({ values: value => { writes.push(value); return { then: resolve => resolve([]), onDuplicateKeyUpdate: async () => [], $returningId: async () => [{ id: 5 }] }; } }),
  update: () => ({ set: value => ({ where: async () => { writes.push(value); return []; } }) }),
  delete: () => ({ where: async () => results.shift() || [{ affectedRows: 1 }] }),
};
require.cache[require.resolve('../src/db/db')] = { exports: fakeDb };
const app = express();
app.use(express.json());
app.use('/admin', require('../src/routes/admin'));
app.use('/auth', require('../src/routes/authorization'));
app.use((error, req, res, next) => res.status(500).json({ error: error.message }));
let server, base;
before(async () => { await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => new Promise(resolve => server.close(resolve)));
async function request(path, method = 'GET', body, role = 'Admin') {
  const headers = { 'Content-Type': 'application/json' };
  if (role) headers.Authorization = `Bearer ${jwt.sign({ userId: 1, role }, process.env.JWT_SECRET)}`;
  const response = await fetch(base + path, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { status: response.status, data: await response.json() };
}
const lesson = { subject: 'Matematika', teacher: 'Teszt Tanár', classroomId: 1, capacity: 20, start: '2099-11-29T08:00:00Z', end: '2099-11-29T09:00:00Z' };
test('unauthenticated visitors cannot browse lessons or administer them', async () => {
  assert.equal((await request('/auth/openClasses', 'GET', null, null)).status, 401);
  assert.equal((await request('/admin/classrooms', 'GET', null, null)).status, 401);
});
test('admin permission is checked against the database, not the token role', async () => {
  results = [[{ role: 'Diák' }]];
  assert.equal((await request('/admin/lessons', 'POST', lesson)).status, 403);
});
test('end before start is rejected', async () => {
  results = [[{ role: 'Admin' }]];
  assert.equal((await request('/admin/lessons', 'POST', { ...lesson, end: lesson.start })).status, 400);
});
test('room overlap is rejected before any insert, with a room lock', async () => {
  results = [[{ role: 'Admin' }], [{ id: 1, capacity: 30 }], [{ id: 9 }]]; writes = []; locks = 0;
  const response = await request('/admin/lessons', 'POST', lesson);
  assert.equal(response.status, 409); assert.match(response.data.error, /Teremütközés/); assert.equal(writes.length, 0); assert.equal(locks, 2);
});
test('lesson capacity cannot exceed room capacity', async () => {
  results = [[{ role: 'Admin' }], [{ id: 1, capacity: 10 }]]; writes = [];
  assert.equal((await request('/admin/lessons', 'POST', lesson)).status, 400); assert.equal(writes.length, 0);
});
test('valid lesson stores its own capacity and starts with zero registrations', async () => {
  results = [[{ role: 'Admin' }], [{ id: 1, capacity: 30 }], [], [{ id: 3 }]]; writes = [];
  assert.equal((await request('/admin/lessons', 'POST', lesson)).status, 201);
  assert.equal(writes.at(-1).capacity, 20); assert.equal(writes.at(-1).participants, 0);
});
test('full lessons reject registration', async () => {
  results = [[{ id: 1, start: lesson.start, capacity: 2, participants: 2 }]]; writes = [];
  assert.equal((await request('/auth/lessons/join/1', 'POST')).status, 409); assert.equal(writes.length, 0);
});
test('duplicate registration is rejected', async () => {
  results = [[{ id: 1, start: lesson.start, capacity: 5, participants: 2 }], [{ user_id: 1 }]];
  assert.equal((await request('/auth/lessons/join/1', 'POST')).status, 409);
});
test('registration inserts membership and updates count while holding a lock', async () => {
  results = [[{ id: 1, start: lesson.start, capacity: 5, participants: 2 }], []]; writes = []; locks = 0;
  assert.equal((await request('/auth/lessons/join/1', 'POST')).status, 201); assert.equal(writes.length, 2); assert.equal(locks, 1);
});
test('cancellation frees a seat, but a missing membership does not', async () => {
  results = [[{ id: 1, start: lesson.start }], [{ affectedRows: 1 }]]; writes = [];
  assert.equal((await request('/auth/lessons/join/1', 'DELETE')).status, 200); assert.equal(writes.length, 1);
  results = [[{ id: 1, start: lesson.start }], [{ affectedRows: 0 }]]; writes = [];
  assert.equal((await request('/auth/lessons/join/1', 'DELETE')).status, 404); assert.equal(writes.length, 0);
});
