const { neon } = require('@neondatabase/serverless');
const { drizzle } = require('drizzle-orm/neon-http');
const schema = require('./schema');

let db = null;

function getDb() {
  if (db) return db;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.warn('DATABASE_URL not set — database operations will be no-ops');
    return null;
  }

  const sql = neon(connectionString);
  db = drizzle(sql, { schema });
  return db;
}

module.exports = { getDb };
