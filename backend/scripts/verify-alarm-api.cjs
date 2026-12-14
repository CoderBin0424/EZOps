const assert = require("node:assert/strict");
const { createApp } = require("../dist/app");
const { ModelService } = require("../dist/ai/model.service");
const { seedRows } = require("./seed-data.cjs");

(async () => {
  const app = await createApp();
  try {
    let prompt;
    app.get(ModelService).complete = async (_, messages) => {
      prompt = messages[0].content;
      return { content: JSON.stringify({
        answer: "验证", citations: ["METER-COMM-001"],
        report: { summary: "验证", causes: [{ cause: "验证", evidence: "验证",
          checks: ["验证"], actions: ["验证"] }], missingData: [], safety: "模拟" },
      }) };
    };
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl() + "/api";
    const get = async path => {
      const response = await fetch(base + path);
      assert.equal(response.status, 200);
      return response.json();
    };
    const list = await get("/alarms");
    for (const row of seedRows) {
      const detail = await get("/alarms/" + row.event_code);
      assert.deepEqual(detail, list.items.find(item => item.id === row.event_code));
      assert.equal(detail.code, row.code);
      assert.equal(detail.reading, row.reading);
      assert.deepEqual(detail.observations, row.observations);
      assert.equal(new Date(detail.snapshotDate + "T" + detail.time + "+08:00").toISOString(), row.occurred_at);
    }
    const filtered = await get("/alarms?severity=严重&q=pump-01");
    assert.ok(filtered.items.some(item => item.id === "AL-001"));
    assert.ok(filtered.items.every(item => item.severity === "严重" && item.code === "PUMP-01"));
    const response = await fetch(base + "/ai/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "analysis", modelId: "kimi", message: "分析", alarmId: "AL-003" }),
    });
    assert.equal(response.status, 201);
    assert.ok(prompt.includes(JSON.stringify(seedRows[2].observations)));
    console.log("Verified seeded alarm list, details, filters and AI input:", list.total);
  } finally {
    await app.close();
  }
})();
