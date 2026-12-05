// Opens the SQLite database and makes sure it is ready to use.
// On the very first run this creates database/pos.db, the tables, and the sample products.

import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Work out the absolute path of the /database folder, so the app
// works no matter which folder "npm start" is run from.
const here = path.dirname(fileURLToPath(import.meta.url));
const databaseDir = path.join(here, '..', '..', 'database');
const dbFile = path.join(databaseDir, 'pos.db');

// better-sqlite3 creates the file automatically if it does not exist.
const db = new Database(dbFile);

// SQLite does not enforce foreign keys unless we switch them on (per connection).
db.pragma('foreign_keys = ON');

// Create the tables (safe to run every time because of "IF NOT EXISTS").
const schemaSql = fs.readFileSync(path.join(databaseDir, 'schema.sql'), 'utf8');
db.exec(schemaSql);

// Load sample products only if there are no products yet.
const { count } = db.prepare('SELECT COUNT(*) AS count FROM products').get();
if (count === 0) {
  const seedSql = fs.readFileSync(path.join(databaseDir, 'seed.sql'), 'utf8');
  db.exec(seedSql);
  console.log('Database seeded with sample products.');
}

export default db;
