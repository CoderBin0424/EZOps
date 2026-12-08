const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../dist/app.module');
const { DatabaseService } = require('../dist/database/database.module');
const { seedRows, snapshotDate } = require('./seed-data.cjs');
const { seed, verifySeed } = require('./seed-runner.cjs');

(async () => {
  let app;
  try {
    app = await NestFactory.createApplicationContext(AppModule, { logger:false, abortOnError:false });
    const verifyOnly = process.argv.includes('--verify');
    const result = await app.get(DatabaseService).withClient(async client => {
      if (!verifyOnly) return seed(client, seedRows);
      await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      try {
        const rows = await verifySeed(client, seedRows);
        const totals = (await client.query('SELECT (SELECT count(*) FROM public.devices) AS devices, (SELECT count(*) FROM public.alarm_events) AS alarms')).rows[0];
        return { verified: rows, totals };
      } finally { await client.query('ROLLBACK'); }
    });
    console.log(JSON.stringify({ status:'ok', snapshotDate, ...result }));
  } catch (error) {
    const code = /^[0-9A-Z]{5}$/.test(error?.code ?? '') ? error.code : 'SEED_FAILED';
    console.error(`Seed failed (${code}). Check migration, permissions and conflicting seed records. Existing records are never overwritten; credentials are not printed.`);
    process.exitCode=1;
  } finally { await app?.close(); }
})();
