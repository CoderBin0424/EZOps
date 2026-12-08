const { test } = require('node:test');
const assert = require('node:assert/strict');
const { seedRows } = require('../scripts/seed-data.cjs');
const { seed } = require('../scripts/seed-runner.cjs');

test('seed preserves original snapshot, device identities and observed facts only', () => {
  assert.equal(seedRows.length,6);
  assert.equal(new Set(seedRows.map(r=>r.code)).size,6);
  assert.equal(new Set(seedRows.map(r=>r.event_code)).size,6);
  assert.equal(seedRows[0].occurred_at,'2026-11-28T02:42:36.000Z');
  assert.equal(seedRows[2].observations.length,3);
  assert.ok(seedRows.every(row=>!('causes' in row) && !('checks' in row)));
});

test('seed rolls back on existing live device conflict instead of overwriting', async () => {
  const calls=[];
  const client={query:async sql=>{
    calls.push(sql);
    return {rowCount:0, rows:sql.startsWith('SELECT *') ? [{...seedRows[0],data_source:'live'}] : []};
  }};
  await assert.rejects(()=>seed(client,seedRows),/Seed conflict/);
  assert.equal(calls.at(-1),'ROLLBACK');
  assert.ok(!calls.some(sql=>sql.startsWith('INSERT INTO public.alarm_events')));
  assert.ok(!calls.includes('COMMIT'));
});
