const express = require('express');
const { eq, and, lt, gt, asc } = require('drizzle-orm');
const db = require('../db/db');
const { users, roles, lessons, classrooms, subjects, teachers } = require('../db/schema');
const requireAuth = require('../utilities/requireAuth');
const router = express.Router();
router.use(requireAuth);
router.use(async (req, res, next) => {
  const [user] = await db.select({ role: roles.role }).from(users).innerJoin(roles, eq(users.role_id, roles.id)).where(eq(users.id, req.user.id));
  if (user?.role.toLowerCase() !== 'admin') return res.status(403).json({ error: 'Adminisztrátori jogosultság szükséges.' });
  next();
});
router.get('/classrooms', async (req, res) => res.json(await db.select().from(classrooms).orderBy(asc(classrooms.name))));
router.post('/lessons', async (req, res, next) => {
  const { subject, teacher, classroomId, start, end, capacity } = req.body;
  const from = new Date(start), to = new Date(end);
  if (typeof subject !== 'string' || !subject.trim() || subject.trim().length > 50 || typeof teacher !== 'string' || !teacher.trim() || teacher.trim().length > 255 || !Number.isInteger(classroomId) || !Number.isInteger(capacity) || capacity < 1 || capacity > 65535 || !Number.isFinite(+from) || !Number.isFinite(+to) || from >= to || from <= new Date()) return res.status(400).json({ error: 'Adj meg érvényes adatokat és jövőbeli kezdő és befejező időpontot.' });
  try {
    await db.transaction(async tx => {
      // A room lock serializes concurrent bookings, including an initially empty room.
      const [room] = await tx.select().from(classrooms).where(eq(classrooms.id, classroomId)).for('update');
      if (!room || capacity > room.capacity) throw Object.assign(new Error('A kapacitás nem haladhatja meg a terem férőhelyeit.'), { status: 400 });
      const overlap = await tx.select({ id: lessons.id }).from(lessons).where(and(eq(lessons.classroom_id, classroomId), lt(lessons.start, to), gt(lessons.end, from))).for('update');
      if (overlap.length) throw Object.assign(new Error('Teremütközés: ebben a teremben már van óra a megadott időpontban.'), { status: 409 });
      await tx.insert(subjects).values({ subject: subject.trim() }).onDuplicateKeyUpdate({ set: { subject: subject.trim() } });
      const [item] = await tx.select().from(subjects).where(eq(subjects.subject, subject.trim()));
      const [person] = await tx.insert(teachers).values({ name: teacher.trim() }).$returningId();
      await tx.insert(lessons).values({ start: from, end: to, capacity, participants: 0, classroom_id: classroomId, subject_id: item.id, teacher_id: person.id });
    });
    res.status(201).json({ message: 'Az óra meghirdetve.' });
  } catch (error) { if (error.status) return res.status(error.status).json({ error: error.message }); next(error); }
});
router.delete('/lessons/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Érvénytelen azonosító.' });
  const [result] = await db.delete(lessons).where(eq(lessons.id, id));
  if (!result.affectedRows) return res.status(404).json({ error: 'Az óra nem található.' });
  res.json({ message: 'Az óra és a hozzá tartozó jelentkezések törölve.' });
});
module.exports = router;
