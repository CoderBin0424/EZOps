const { test } = require("node:test");
const assert = require("node:assert/strict");
const { ConfigService } = require("@nestjs/config");
const { DatabaseService } = require("../dist/database/database.module");
const { validateEnvironment } = require("../dist/config/environment");

test("database configuration is optional but rejects incomplete enabled settings", () => {
  assert.equal(validateEnvironment({}).DB_ENABLED, false);
  assert.throws(() => validateEnvironment({ DB_NAME: "test" }), /Missing DB_HOST/);
  assert.throws(() => validateEnvironment({ DB_ENABLED: "true", DB_PORT: "bad" }), /Invalid DB_PORT/);
  assert.throws(() => validateEnvironment({ DB_ENABLED: "yes" }), /DB_ENABLED/);
});

test("database readiness rejects disabled configuration and sanitizes connection failures", async () => {
  const db = new DatabaseService(new ConfigService({ DB_ENABLED: false }));
  await assert.rejects(db.check(), /数据库尚未启用/);
  db.pool = { query: async () => { throw new Error("secret-password"); }, end: async () => {} };
  await assert.rejects(db.check(), (error) => error.getStatus() === 503 && !error.message.includes("secret-password"));
  db.pool.query = async () => ({ rows: [{ value: 1 }] });
  assert.deepEqual(await db.check(), { status: "ok", database: "connected" });
  await db.onModuleDestroy();
});
