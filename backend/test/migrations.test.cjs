const { test } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { migrate, readMigrations } = require('../scripts/migration-runner.cjs');

test('migration runner skips applied versions and rejects edited migration history', async () => {
  const migrations = readMigrations(join(__dirname, '../migrations'));
  assert.equal(migrations.length, 1);
  const calls = [];
  const rows = migrations.map(({ name, checksum }) => ({ name, checksum }));
  const client = { query: async (sql) => { calls.push(sql); return { rows: sql.startsWith('SELECT name') ? rows : [] }; } };
  assert.deepEqual(await migrate(client, migrations), { applied: [], skipped: 1 });
  assert.ok(!calls.includes(migrations[0].sql));
  rows[0].checksum = 'modified';
  await assert.rejects(() => migrate(client, migrations), /history mismatch/);
  assert.equal(calls.at(-1), 'ROLLBACK');
});

test('failed DDL rolls back without recording a successful migration', async () => {
  const calls = [];
  const client = { query: async (sql) => {
    calls.push(sql);
    if (sql === 'broken SQL') throw new Error('bad DDL');
    return { rows: [] };
  } };
  await assert.rejects(() => migrate(client, [{name:'001_test.sql', checksum:'test', sql:'broken SQL'}]), /bad DDL/);
  assert.equal(calls.at(-1), 'ROLLBACK');
  assert.ok(!calls.some(sql => sql.startsWith('INSERT INTO schema_migrations')));
  assert.ok(!calls.includes('COMMIT'));
});
