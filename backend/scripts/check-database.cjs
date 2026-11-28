const { NestFactory } = require("@nestjs/core");
const { AppModule } = require("../dist/app.module");
const { DatabaseService } = require("../dist/database/database.module");

(async () => {
  let app;
  try {
    app = await NestFactory.createApplicationContext(AppModule, { logger: false, abortOnError: false });
    const result = await app.get(DatabaseService).check();
    console.log(JSON.stringify(result));
  } catch {
    console.error("Database check failed. Check PostgreSQL service and DB_* settings; credentials are not printed.");
    process.exitCode = 1;
  } finally {
    await app?.close();
  }
})();
