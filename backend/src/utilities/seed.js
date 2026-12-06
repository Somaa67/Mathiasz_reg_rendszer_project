const db = require('../db/db');
const bcrypt = require('bcrypt');
const { eq } = require('drizzle-orm');
const { roles, users, classrooms } = require('../db/schema');
async function seed() {
  for (const role of ['Diák', 'Admin']) await db.insert(roles).values({ role }).onDuplicateKeyUpdate({ set: { role } });
  for (const name of ['A1', 'C1', 'D2', 'Gyakorló Terem']) {
    const [existing] = await db.select().from(classrooms).where(eq(classrooms.name, name));
    if (!existing) await db.insert(classrooms).values({ name, capacity: 30 });
  }
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 8 || Buffer.byteLength(password) > 72) throw new Error('Az adminjelszó legalább 8 karakter és legfeljebb 72 bájt legyen.');
    const [existing] = await db.select().from(users).where(eq(users.email, email));
    if (existing) console.log('A megadott e-mail már létezik; jogosultságát és jelszavát nem módosítottuk.');
    else {
      const [role] = await db.select().from(roles).where(eq(roles.role, 'Admin'));
      await db.insert(users).values({ name: 'Adminisztrátor', email, password: await bcrypt.hash(password, 10), role_id: role.id });
    }
  }
  console.log('Szerepkörök és termek feltöltve. Admin létrehozásához ADMIN_EMAIL és ADMIN_PASSWORD szükséges.');
}
seed().then(() => process.exit(0)).catch(error => { console.error(error.message); process.exit(1); });
