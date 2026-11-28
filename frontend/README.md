# 能源智维前端

React + TypeScript + Vite。包含园区静态背景、实时北京时间、告警列表与 AI 助手。

## 启动

在根目录的两个 PowerShell 终端分别运行：

```powershell
.\backend.cmd
.\frontend.cmd
```

前端默认 http://localhost:5173；后端 http://127.0.0.1:3000。两个脚本均使用 .nvmrc 指定的 Node.js。若在 frontend 目录且 Node.js 版本正确，也可使用 npm run dev。

开发代理在 vite.config.ts，将 /api 请求转发给本地后端。Vite preview/静态部署不包含此开发代理；部署时需配置同源 /api 反向代理。

## 功能

- 告警从后端获取，支持等级与关键词筛选、加载失败重试。
- AI 面板支持日常聊天、手册知识问答、告警分析和继续追问。
- 发送按钮左侧切换模型，模型配置状态来自后端；未配置时禁用发送并显示配置提示。
- 列表点击 AI 分析会首次自动请求，已有会话则恢复；“重新分析”明确触发再次调用。
- 生成期间显示等待状态，可停止生成，不支持逐字流式输出。
- 展示结构化报告和可展开的手册引用原文。
- 对话按告警隔离，收起不会丢失，刷新清空；新对话清空普通会话。
- 模型密钥只填写在 backend/.env，详见 ../backend/README.md。

## 代码

- src/App.tsx：获取告警、列表与面板选择状态。
- src/components/AssistantPanel.tsx：模型选择、会话、请求与结果展示。
- src/lib/api.ts：后端接口与类型定义。
- src/data/alarms.ts：仅保留告警类型，实际数据统一由后端提供。
- src/components/CampusScene.tsx：静态背景，后续可替换 R3F。
- ASSETS.md：素材及生成提示词。

根目录执行 `.\frontend.cmd run build` 构建，`.\frontend.cmd run lint` 检查代码。当前模拟设备与手册不是真实现场资料，真实模型效果需填入密钥后验收。
