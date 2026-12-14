const { test } = require("node:test");
const assert = require("node:assert/strict");
process.env.DB_ENABLED = "false";
const { createApp } = require("../dist/app");
const { validateEnvironment } = require("../dist/config/environment");

test("configuration rejects invalid ports and providers", () => {
  assert.throws(() => validateEnvironment({ PORT: "bad" }));
  assert.throws(() => validateEnvironment({ LLM_PROVIDER: "unknown" }));
  assert.throws(() => validateEnvironment({ CORS_ORIGINS: "*" }));
});

test("HTTP endpoints, filtering, errors and CORS", async () => {
  const app = await createApp();
  try {
    await app.listen(0, "127.0.0.1");
    const base = `${await app.getUrl()}/api`;
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
    assert.equal((await health.json()).status, "ok");
    assert.equal((await fetch(`${base}/alarms`)).status, 503);
    assert.equal((await fetch(`${base}/alarms/AL-001`)).status, 503);
    require("./alarm-fixture.cjs").installAlarmFixture(app);
    const response = await fetch(`${base}/alarms`, {
      headers: { Origin: "http://localhost:5173" },
    });
    assert.equal(
      response.headers.get("access-control-allow-origin"),
      "http://localhost:5173",
    );
    const list = await response.json();
    assert.equal(list.total, 6);
    const filtered = await (
      await fetch(
        `${base}/alarms?severity=${encodeURIComponent("严重")}&q=PUMP-01`,
      )
    ).json();
    assert.equal(filtered.total, 1);
    assert.equal(filtered.items[0].id, "AL-001");
    assert.equal(
      (await (await fetch(`${base}/alarms/AL-001`)).json()).id,
      "AL-001",
    );
    assert.equal((await fetch(`${base}/alarms/missing`)).status, 404);
    assert.equal((await fetch(`${base}/alarms?severity=unknown`)).status, 400);
    assert.equal(
      (await fetch(`${base}/alarms?q=${"x".repeat(101)}`)).status,
      400,
    );
    const foreign = await fetch(`${base}/health`, {
      headers: { Origin: "https://example.com" },
    });
    assert.equal(foreign.headers.get("access-control-allow-origin"), null);
  } finally {
    await app.close();
  }
});
