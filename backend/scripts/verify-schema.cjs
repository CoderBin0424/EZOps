const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../dist/app.module');
const { DatabaseService } = require('../dist/database/database.module');

async function verify(client) {
  await client.query('BEGIN');
  try {
    await client.query('SET LOCAL search_path TO public');
    const counts = await client.query('SELECT (SELECT count(*) FROM devices) AS devices, (SELECT count(*) FROM alarm_events) AS alarms');
    const deviceId = randomUUID();
    const prefix = `verify-${randomUUID()}`;
    await client.query("INSERT INTO devices(id,code,name,device_type,location,data_source) VALUES ($1,$2,'验证设备','pump','测试位置','mock')", [deviceId, prefix]);
    const insert = (code, dev = deviceId, severity = '警告', resolved = null) => client.query(
      `INSERT INTO alarm_events(event_code,device_id,alarm_type,severity,title,reading,occurred_at,resolved_at,data_source)
       VALUES($1,$2,'pressure_low',$3,'验证告警','测试读数','2026-11-28T10:42:36+08:00',$4,'mock') RETURNING id,occurred_at`,
      [code, dev, severity, resolved]);
    const rejects = async (fn, expected) => {
      await client.query('SAVEPOINT invalid_input');
      await assert.rejects(fn, error => [].concat(expected).includes(error.code));
      await client.query('ROLLBACK TO SAVEPOINT invalid_input');
      await client.query('RELEASE SAVEPOINT invalid_input');
    };
    const event = (await insert(prefix)).rows[0];
    assert.equal(event.occurred_at.toISOString(), '2026-11-28T02:42:36.000Z');
    await rejects(() => insert(prefix + '-duplicate'), '23505');
    await rejects(() => insert(prefix + '-orphan', randomUUID()), '23503');
    await rejects(() => insert(prefix + '-severity', deviceId, '未知'), '23514');
    await rejects(() => insert(prefix + '-time', deviceId, '警告', '2026-11-27T00:00:00Z'), '23514');
    await rejects(() => client.query('DELETE FROM devices WHERE id=$1', [deviceId]), ['23503', '23001']);
    await client.query("UPDATE alarm_events SET resolved_at='2026-11-28T11:00:00+08:00' WHERE id=$1", [event.id]);
    await insert(prefix + '-new');
    await rejects(() => client.query("UPDATE alarm_events SET observations='{}'::jsonb WHERE id=$1", [event.id]), '23514');
    return { status: 'ok', checks: 8, existingRows: counts.rows[0], testData: 'rolled_back' };
  } finally { await client.query('ROLLBACK'); }
}
(async () => {
  let app;
  try {
    app = await NestFactory.createApplicationContext(AppModule, { logger: false, abortOnError: false });
    console.log(JSON.stringify(await app.get(DatabaseService).withClient(verify)));
  } catch (error) {
    console.error('Schema verification failed. Check migration status and database permissions. Credentials and row data are not printed.');
    console.error({ code: error.code });
    process.exitCode = 1;
  } finally { await app?.close(); }
})();
