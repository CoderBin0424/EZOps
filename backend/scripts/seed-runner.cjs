const { isDeepStrictEqual } = require('node:util');

function assertMatches(actual, expected, fields, code) {
  if (!actual || fields.some(key => !isDeepStrictEqual(actual[key], expected[key])))
    throw new Error(`Seed conflict or missing record: ${code}. Existing data was not overwritten.`);
}

async function verifySeed(client, seedRows) {
  const results = [];
  for (const row of seedRows) {
    const { rows } = await client.query(`SELECT d.id AS device_id, a.id AS alarm_id,
      d.code,d.name,d.device_type,d.location,d.data_source AS device_source,
      a.event_code,a.alarm_type,a.severity,a.title,a.reading,a.occurred_at,a.resolved_at,a.observations,a.data_source
      FROM public.alarm_events a JOIN public.devices d ON d.id=a.device_id WHERE a.event_code=$1`, [row.event_code]);
    const actual = rows[0];
    if (actual) actual.occurred_at = actual.occurred_at.toISOString();
    assertMatches(actual, {...row, device_source:'mock', data_source:'mock', resolved_at:null},
      [...Object.keys(row), 'device_source','data_source','resolved_at'], row.event_code);
    results.push({ device: actual.code, alarm: actual.event_code, deviceId: actual.device_id, alarmId: actual.alarm_id });
  }
  return results;
}

async function seed(client, seedRows) {
  await client.query('BEGIN');
  try {
    await client.query("SET LOCAL lock_timeout = '4s'");
    await client.query('SELECT pg_advisory_xact_lock(78241, 1)');
    let devicesInserted = 0, alarmsInserted = 0;
    for (const row of seedRows) {
      const inserted = await client.query(`INSERT INTO public.devices(code,name,device_type,location,data_source)
        VALUES($1,$2,$3,$4,'mock') ON CONFLICT(code) DO NOTHING`, [row.code,row.name,row.device_type,row.location]);
      devicesInserted += inserted.rowCount;
      const { rows } = await client.query('SELECT * FROM public.devices WHERE code=$1 FOR UPDATE', [row.code]);
      assertMatches(rows[0], {...row, data_source:'mock'}, ['code','name','device_type','location','data_source'], row.code);
      const alarm = await client.query(`INSERT INTO public.alarm_events
        (event_code,device_id,alarm_type,severity,title,reading,observations,occurred_at,data_source)
        VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8,'mock') ON CONFLICT(event_code) DO NOTHING`,
        [row.event_code,rows[0].id,row.alarm_type,row.severity,row.title,row.reading,JSON.stringify(row.observations),row.occurred_at]);
      alarmsInserted += alarm.rowCount;
      await client.query('SELECT id FROM public.alarm_events WHERE event_code=$1 FOR UPDATE', [row.event_code]);
    }
    const verified = await verifySeed(client, seedRows);
    await client.query('COMMIT');
    return { devicesInserted, alarmsInserted, verifiedDevices: new Set(verified.map(r => r.deviceId)).size, verifiedAlarms: verified.length };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}
module.exports = { seed, verifySeed };
