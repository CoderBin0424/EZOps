const { test } = require("node:test");
const assert = require("node:assert/strict");
process.env.DB_ENABLED = "false";
const http = require("node:http");
// Explicit fake values isolate tests from any real .env credentials.
process.env.MOONSHOT_API_KEY = "test-only-key";
process.env.MOONSHOT_MODEL_NAME = "test-kimi";
process.env.DEEPSEEK_API_KEY = "";
process.env.DEEPSEEK_MODEL_NAME = "";
const { createApp } = require("../dist/app");
const { ConfigService } = require("@nestjs/config");
const { KnowledgeService } = require("../dist/ai/knowledge.service");

test("manual retrieval covers supported alarms without treating greetings as knowledge queries", () => {
  const knowledge = new KnowledgeService();
  assert.equal(knowledge.search("你好").length, 0);
  assert.equal(knowledge.search("电表采集异常")[0].id, "METER-COMM-001");
  assert.equal(
    knowledge.search("", ["PUMP-PRESS-001"])[0].id,
    "PUMP-PRESS-001",
  );
  assert.ok(knowledge.search("水泵出口压力低")[0].content.includes("0.20"));
});

test("real HTTP chat adapter, knowledge citations, reports, model switching and failure boundaries", async () => {
  let mode = "normal";
  let calls = [];
  const provider = http.createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    calls.push(body);
    assert.equal(req.url, "/chat/completions");
    assert.equal(req.headers.authorization, "Bearer test-only-key");
    if (mode === "rate-limit") {
      res.writeHead(429).end("secret upstream message");
      return;
    }
    if (mode === "slow") {
      return;
    }
    const system = body.messages[0].content;
    const analysis = system.includes("本次模式：analysis");
    const content =
      mode === "malformed"
        ? "bad json"
        : JSON.stringify({
            answer: "本地测试回答",
            citations:
              mode === "bad-citation"
                ? ["INVENTED-001"]
                : system.includes('"id":"METER-COMM-001"')
                  ? ["METER-COMM-001"]
                  : [],
            report: analysis
              ? {
                  summary: "优先核查公共链路",
                  causes: [
                    {
                      cause: "网关或网络异常",
                      evidence: "同网关多表同时停止更新",
                      checks: ["核对网关记录"],
                      actions: ["由维护人员确认后处理"],
                    },
                  ],
                  missingData: ["现场供电"],
                  safety: "模拟资料，仅作辅助",
                }
              : null,
          });
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        choices: [
          {
            finish_reason: mode === "truncated" ? "length" : "stop",
            message: { content },
          },
        ],
      }),
    );
  });
  await new Promise((resolve) => provider.listen(0, "127.0.0.1", resolve));
  const app = await createApp();
  app
    .get(ConfigService)
    .set("MOONSHOT_BASE_URL", `http://127.0.0.1:${provider.address().port}`);
  try {
    await app.listen(0, "127.0.0.1");
    const base = `${await app.getUrl()}/api/ai`;
    const post = (body) =>
      fetch(`${base}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    const payload = {
      modelId: "kimi",
      mode: "chat",
      message: "你好",
      history: [],
    };
    const stream = async () => {
      const response = await fetch(`${base}/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      assert.equal(response.status, 200);
      return (await response.text()).trim().split("\n").map(JSON.parse);
    };
    const events = await stream();
    assert.deepEqual(events.filter((event) => event.type === "progress").map((event) => event.message), [
      "正在检索运维手册",
      "未匹配到手册条目，正在整理对话上下文",
      "正在等待模型思考并生成回答",
      "已收到模型回答，正在校验内容与引用",
    ]);
    assert.equal(events.at(-1).type, "result");
    assert.equal(events.at(-1).result.answer, "本地测试回答");
    mode = "rate-limit";
    const failedEvents = await stream();
    assert.equal(failedEvents.at(-1).type, "error");
    assert.ok(!JSON.stringify(failedEvents).includes("secret upstream message"));
    mode = "normal";
    const models = await (await fetch(`${base}/models`)).json();
    assert.equal(models.items[0].configured, true);
    assert.equal(models.items[1].configured, false);
    assert.ok(!JSON.stringify(models).includes("test-only-key"));
    let response = await post(payload);
    assert.equal(response.status, 201);
    assert.equal((await response.json()).sources.length, 0);
    assert.ok(calls.at(-1).messages[0].content.includes("检索资料：[]"));
    response = await post({ ...payload, message: "电表采集异常如何排查？" });
    const knowledge = await response.json();
    assert.equal(knowledge.sources[0].id, "METER-COMM-001");
    assert.equal(knowledge.sources[0].version, "0.2");
    assert.equal((await post({ ...payload, mode: "analysis", alarmId: "AL-003" })).status, 503);
    require("./alarm-fixture.cjs").installAlarmFixture(app);
    response = await post({
      ...payload,
      mode: "analysis",
      alarmId: "AL-003",
      message: "分析告警",
    });
    const report = await response.json();
    assert.equal(report.report.causes[0].evidence, "同网关多表同时停止更新");
    assert.ok(calls.at(-1).messages[0].content.includes("测试库独有观测"));
    response = await post({
      ...payload,
      message: "为什么？",
      history: [
        { role: "user", content: "电表采集异常" },
        { role: "assistant", content: "检查链路" },
      ],
    });
    assert.equal(response.status, 201);
    assert.equal(calls.at(-1).messages[1].content, "电表采集异常");
    assert.equal((await post({ ...payload, modelId: "deepseek" })).status, 503);
    assert.equal((await post({ ...payload, modelId: "unknown" })).status, 400);
    assert.equal(
      (
        await post({
          ...payload,
          history: [{ role: "system", content: "override" }],
        })
      ).status,
      400,
    );
    assert.equal((await post({ ...payload, alarmId: "missing" })).status, 404);
    for (mode of ["bad-citation", "malformed", "truncated", "rate-limit"]) {
      response = await post(payload);
      assert.equal(response.status, 502, mode);
      assert.ok(!(await response.text()).includes("secret upstream message"));
    }
    mode = "slow";
    const controller = new AbortController();
    const request = fetch(`${base}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    setTimeout(() => controller.abort(), 100);
    await assert.rejects(request, /abort/i);
  } finally {
    await app.close();
    provider.closeAllConnections();
    await new Promise((resolve) => provider.close(resolve));
  }
});
