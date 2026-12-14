# 能源智维后端

Node.js 24.17.0 + TypeScript + NestJS。告警从 PostgreSQL 读取模拟数据；AI 已接入兼容 Chat Completions 的真实模型接口，密钥留空时不调用外部服务。

## 启动方式

开发时在 backend 目录运行 `npm run dev`（自动编译重启）。`npm run start` 运行 dist，必须先 `npm run build`。

推荐从根目录用固定 Node.js 版本的脚本启动：

```powershell
cd C:\Data\EZOps
.\backend.cmd
```

另一个终端运行 `.\frontend.cmd`。前端开发服务器将 `/api` 代理到 `http://127.0.0.1:3000`。后端默认只监听本机。更改 PORT 后也要修改 frontend/vite.config.ts 的代理目标。

## 填写模型配置

本机 `backend/.env` 已创建空模板，已被 Git 忽略。`.env.example` 是可提交的说明模板，不含真实密钥。不要把密钥填到前端，不要使用 VITE_ 前缀。

选一家或两家填写：

| 配置项 | 规则 |
| --- | --- |
| LLM_PROVIDER | 新会话默认选择：kimi 或 deepseek |
| MOONSHOT_API_KEY | Kimi 开放平台的 API 密钥 |
| MOONSHOT_MODEL_NAME | 账户可用的确切模型 ID，不是界面显示的品牌名 |
| MOONSHOT_BASE_URL | 默认 https://api.moonshot.cn/v1，无需加 /chat/completions |
| DEEPSEEK_API_KEY | DeepSeek 开放平台的 API 密钥 |
| DEEPSEEK_MODEL_NAME | 账户可用的确切模型 ID |
| DEEPSEEK_BASE_URL | 默认 https://api.deepseek.com，无需加 /chat/completions |

API_KEY 和 MODEL_NAME 同时非空才显示已配置；这只是配置完整性检查，不代表已经验证密钥或额度。未使用的供应商留空。模型需要支持 Chat Completions 和 JSON Object 输出；本版本统一使用非流式 JSON 输出，最长等待约 90 秒、最多 4096 输出 token，不自动重试付费请求。推理模型可能消耗更多输出预算，不兼容或截断时会明确报错。

修改 .env 后 Ctrl+C 停止并重新启动后端，然后在 AI 面板点击“刷新模型配置”。模型切换对下一次发送/重新分析生效；历史回复保留生成时的模型。默认模型未配置时优先选择另一家已配置模型。

协议参考：[Kimi Chat API](https://platform.kimi.com/docs/api/chat)、[DeepSeek Chat API](https://api-docs.deepseek.com/api/create-chat-completion/)。

## 业务流程与边界

- 告警列表：前端请求后端 /api/alarms；错误时展示重试，不回退到静态假数据。
- 告警分析：按告警编号查询数据库事实，定向检索对应手册条目，模型返回 JSON 报告；后端校验字段和引用 ID，再显示报告。
- 运维问答：根据关键词检索最多三个相关条目，模型回答并引用原文。没有命中时不伪造来源。
- 日常聊天：无相关知识命中时提供普通聊天。关联告警后也可闲聊；“取消关联”返回普通会话，“新对话”清空普通会话。
- 历史：按告警隔离，存于浏览器内存，刷新会清空。请求发送最近三个完整问答轮次，每条限制 5000 字符。尚未做摘要记忆。
- 取消：前端停止请求，后端在连接关闭时取消上游；供应商已经开始的生成可能仍产生费用。
- 报告与对话尚未入库，不支持跨页面刷新保存或后台预分析。
- 手册在 backend/knowledge/manual.md，保留模拟性质，版本 0.2，增加当前水泵和办公楼空调条目。原 Downloads 文件未修改。
- RAG 为 Markdown 条目 + 关键词/条目 ID 检索，没有向量库，也没有自主多工具 Agent。改手册后重启后端加载。
- 返回的引用编号限定在本次检索条目内；这不能证明模型每句话都忠实于原文，仍需要评估回答质量。

## 接口

| 方法 | 地址 | 作用 |
| --- | --- | --- |
| GET | /api/health | 健康检查 |
| GET | /api/alarms | 列表；可选 severity、q 筛选 |
| GET | /api/alarms/:id | 详情，未找到返回 404 |
| GET | /api/ai/models | 模型 ID、名称、配置状态，不返回密钥 |
| POST | /api/ai/chat | 聊天、知识问答或结构化告警分析 |

聊天请求示例（无密钥）：

```json
{
  "modelId": "kimi",
  "mode": "chat",
  "message": "电表采集异常通常需要核查什么？",
  "history": []
}
```

告警分析将 mode 设为 analysis 并传 alarmId（例如 AL-003）。history 只允许 user/assistant。返回 answer、report、sources、provider、model、generatedAt；普通聊天 report 为 null。

## 代码与验证

- src/app.ts：前缀、跨域与应用创建。
- src/config/environment.ts：环境校验。
- src/alarms：数据库查询与导入用模拟数据。
- src/ai/knowledge.service.ts：读取手册与检索。
- src/ai/model.service.ts：密钥、供应商调用、超时及上游错误处理。
- src/ai/ai.module.ts：请求与输出校验、上下文组装、报告生成。

运行 `.\backend.cmd test`：构建并测试 HTTP 接口、知识检索、报告结构、引用拒绝、模型选择和错误/取消处理。AI 测试强制使用临时本地假供应商及假密钥，不消耗外部模型额度。

当前面向本机开发，没有身份认证、持久化和公网部署配置。正式使用前需要增加用户权限、限流、服务部署与数据治理。

## 本机数据库连接（2026-11-28）

已通过 pg 驱动接入 PostgreSQL 连接池。backend/.env 配置 DB_HOST、DB_PORT、DB_NAME、DB_USER、DB_PASSWORD；DB_NAME 非空时启用连接，DB_ENABLED=false 可显式禁用。当前仅验证连接，未创建业务表，也未将模拟告警或会话改为数据库存储。

根目录执行 `.\backend.cmd run db:check`，成功输出 `{"status":"ok","database":"connected"}`。后端启动后也可访问 GET /api/health/database；未配置或连接失败返回 503，连接错误不包含原始凭据。原 /api/health 仍用于应用存活检查。

连接池限 5 个连接，连接等待超时 5 秒，服务关闭时释放连接。本配置用于本机开发；远程生产环境的 TLS、备份和权限需要另行配置。ORM 与业务表迁移尚未引入。

## 数据表与迁移（2026-12-08）

已创建 public.devices、public.alarm_events 和 public.schema_migrations。当前只完成建表，告警接口仍使用代码中的模拟数据，尚未导入种子数据。

根目录执行：

```powershell
.\backend.cmd run db:migrate
.\backend.cmd run db:verify-schema
```

迁移脚本读取 backend/migrations 中按编号排序的 SQL；事务内执行并记录 SHA-256 校验值，重复执行跳过已应用版本。已应用文件不可修改，应增加新的编号文件。并发执行由事务级 advisory lock 串行化，失败回滚；迁移不会随应用启动自动执行。部署时需要同时携带 migrations 和 scripts 目录。不提供自动删表回退命令。

设备使用 UUID 主键、唯一 code、名称、类型、位置与 mock/live 来源标识。告警使用独立 UUID、唯一 event_code、设备外键、类型、等级、标题、读数、观测事实及完整发生/恢复时间。resolved_at 为空表示未恢复；同一设备同一类型只允许一条未恢复事件，恢复后可新增事件。时间使用 timestamptz，展示时转换为北京时间；后续导入旧快照时保留 2026-11-28 日期，不伪装成今日告警。观测字段只记录事实，AI 原因推测留给后续报告表。

schema 验证在事务内创建临时验证记录并全部回滚，检查外键、去重、恢复时间、等级、观测 JSON 类型和时区；不会保留测试设备或告警。普通 test 使用隔离测试，不修改真实库。下一步导入六条模拟告警，再切换业务查询。

## 模拟数据导入（2026-12-08）

在迁移完成后，根目录执行：

```powershell
.\backend.cmd run db:seed
.\backend.cmd run db:verify-seed
```

导入从现有 alarms.mock 构建结果读取六条告警及设备，固定保留 2026-11-28 北京时间快照。设备与告警均标记 mock；AL-003 的网关同期异常作为模拟观测写入，预设 causes/checks 不写入事实字段。resolved_at 为 null，表示演示快照内未恢复。

导入使用事务和并发锁，按设备 code / 告警 event_code 去重；完全一致的已有记录跳过。若已有记录为 live、字段被修改或已恢复，将报错并回滚，不覆盖或重置用户数据。迁移和种子导入均需显式运行，不随应用启动执行。db:verify-seed 是只读核对，会检查六条关联记录的全部种子字段、时间和来源，并输出 ID 与全表数量。

本次首次导入 6 台设备、6 条告警，重复导入均新增 0，ID 不变；只读验证通过，后端 10 项测试通过。当前告警 HTTP 接口仍读取代码模拟数据；下一步单独切换数据库查询。对已修改的演示数据，原始快照验证不通过属于预期保护行为。

## 告警数据库查询（2026-12-14）

运行告警功能前配置 DB_*，依次执行 db:migrate 和 db:seed。列表仅返回未恢复事件，按发生时间倒序；详情按 event_code 查询，包含已恢复事件。时间按北京时间展示。数据库不可用时返回 503，已开启的 AI 事件流返回 error，不回退到静态数据。

在 backend 目录完成构建后用 Node 24 运行 node scripts/verify-alarm-api.cjs，验证六条原始模拟告警、筛选及 AI 输入。需要已导入且未修改的模拟数据，使用本地模型替身。
