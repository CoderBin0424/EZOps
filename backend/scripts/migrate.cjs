const { join } = require('node:path');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('../dist/app.module');
const { DatabaseService } = require('../dist/database/database.module');
const { migrate, readMigrations } = require('./migration-runner.cjs');

(async () => {
  let app;
  try {
    const migrations = readMigrations(join(__dirname, '../migrations'));
    app = await NestFactory.createApplicationContext(AppModule, { logger: false, abortOnError: false });
    const result = await app.get(DatabaseService).withClient(client => migrate(client, migrations));
    console.log(JSON.stringify(result));
  } catch (error) {
    const code = /^[0-9A-Z]{5}$/.test(error?.code ?? '') ? error.code : 'MIGRATION_FAILED';
    console.error(`Migration failed (${code}). Check DB configuration, table conflicts and migration file history. No credentials are printed.`);
    process.exitCode = 1;
  } finally { await app?.close(); }
})();
