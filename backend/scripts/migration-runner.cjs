const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');

function readMigrations(directory) {
  return readdirSync(directory).filter(name => /^\d{3}_[a-z0-9_]+\.sql$/.test(name)).sort().map(name => {
    const sql = readFileSync(join(directory, name), 'utf8');
    return { name, sql, checksum: createHash('sha256').update(sql).digest('hex') };
  });
}

async function migrate(client, migrations) {
  await client.query('BEGIN');
  try {
    await client.query("SET LOCAL search_path TO public");
    await client.query("SET LOCAL lock_timeout = '4s'");
    // Serialize migration runs; release the lock on commit or rollback.
    await client.query('SELECT pg_advisory_xact_lock(78241, 1)');
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const { rows } = await client.query('SELECT name, checksum FROM schema_migrations ORDER BY name');
    for (const row of rows) {
      if (!migrations.some(m => m.name === row.name && m.checksum === row.checksum))
        throw new Error('Migration history mismatch. Restore applied files before continuing.');
    }
    const applied = [];
    for (const migration of migrations) {
      if (rows.some(row => row.name === migration.name)) continue;
      if (rows.some(row => row.name > migration.name)) throw new Error('Out-of-order migration.');
      await client.query(migration.sql);
      await client.query('INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)', [migration.name, migration.checksum]);
      applied.push(migration.name);
    }
    await client.query('COMMIT');
    return { applied, skipped: rows.length };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}
module.exports = { migrate, readMigrations };
