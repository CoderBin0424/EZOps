# 能源智维前端

使用 React + TypeScript + Vite，当前为告警工作台静态交互演示，包含园区背景、品牌标识、北京时间、告警筛选搜索和 AI 侧边面板。

## 环境与启动

Node.js 24.17.0。推荐通过根目录脚本运行，它不会改变全局 Node.js 版本。

```powershell
cd C:\Data\EZOps\frontend
..\frontend.cmd
```

以终端输出的本地地址为准，默认 http://localhost:5173。

## 常用命令

以下命令均在 frontend 目录执行：

- `..\frontend.cmd ci`：首次获取项目时安装锁定的依赖。
- `..\frontend.cmd`：启动开发服务器，保存代码后自动更新。
- `..\frontend.cmd run build`：执行 TypeScript 检查并生成 dist 生产文件。
- `..\frontend.cmd run lint`：使用 Oxlint 检查代码。
- `..\frontend.cmd run preview`：本地预览构建产物，需要先 build。

## 从哪里开始读

- `index.html`：HTML 入口。
- `src/main.tsx`：将 React 应用挂载到页面。
- `src/App.tsx`：主页面与告警筛选、选择状态。
- `src/App.css`：工作台与聊天面板样式。
- `src/index.css`：全局基础样式。
- `vite.config.ts`：Vite 配置。

前端依赖和锁文件均位于本目录。数据位于 src/data/alarms.ts，均为固定模拟数据。AI 分析和追问均为预设演示内容，无后端或 LLM 请求。对话按告警在当前页面内存中分别保存，收起不丢失，刷新会重置。场景层为 src/components/CampusScene.tsx，后续可替换为 R3F。视觉素材与生成提示词见 ASSETS.md。

