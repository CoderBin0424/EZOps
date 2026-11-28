// 临时本地假供应商：仅用于浏览器验证 Markdown 渲染，验证后删除。
const http = require("node:http");

const chatAnswer = [
  "**通讯链路异常**是电表离线的常见原因之一（引用 METER-COMM-001）。",
  "",
  "排查建议：",
  "1. 检查网关供电与指示灯",
  "2. 核对同一网关下其他电表是否同时离线",
  "",
  "- 单表离线优先查表计供电",
  "- 多表离线优先查网关",
  "",
  "| 现象 | 可能原因 |",
  "| --- | --- |",
  "| 多表同时离线 | 网关或上行链路异常 |",
  "| 单表离线 | 表计供电或 485 接线问题 |",
  "",
  "示例命令：`ping 192.168.1.10`",
  "",
  "```text",
  "gateway status: offline",
  "last sample: 10:26:08",
  "```",
  "",
  "参考 [安全链接](https://example.com/docs) 与 [危险链接](javascript:window.__markdownXssLink=1)。",
  "",
  "<script>window.__markdownXss = true;</script><b>raw-html-bold</b>",
].join("\n");

const report = {
  summary: "优先核查**公共链路**",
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
};

http
  .createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    const system = body.messages[0].content;
    console.log("has METER id:", system.includes('"id":"METER-COMM-001"'));
    console.log("system tail:", system.slice(-300));
    const analysis = system.includes("本次模式：analysis");
    const content = JSON.stringify({
      answer: analysis ? "已完成分析，见结构化报告。" : chatAnswer,
      citations: system.includes('"id":"METER-COMM-001"')
        ? ["METER-COMM-001"]
        : [],
      report: analysis ? report : null,
    });
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        choices: [{ finish_reason: "stop", message: { content } }],
      }),
    );
  })
  .listen(4311, "127.0.0.1", () => console.log("fake provider on 4311"));