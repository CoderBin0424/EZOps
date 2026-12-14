# 能源智维 AI 助手

面向企业能源管理与设备运维的项目，当前阶段先开发前端页面。

## 项目结构

```text
EZOps/
├── frontend/     # React + TypeScript + Vite 前端
├── backend/      # Node.js + TypeScript + NestJS 最小后端
├── .gitignore    # 整个项目的 Git 忽略规则
├── .nvmrc        # Node.js 版本：24.17.0
├── frontend.cmd  # 使用项目指定的 Node.js 运行前端
└── README.md
```

前后端放在同一项目目录，分别管理依赖、启动和构建。前后端均可独立启动；前端已通过 /api 代理调用后端告警与聊天接口。

## 启动前端

在 PowerShell 中执行：

```powershell
cd C:\Data\EZOps
.\frontend.cmd
```

脚本读取 `.nvmrc`，直接使用 nvm 安装目录中的 Node.js 24.17.0。只调整子进程环境，不执行 `nvm use`，不修改全局 Node.js 版本。即使全局使用 Node.js 14，也可以启动本项目。需要预先通过 `nvm install 24.17.0` 安装该版本。

本次已保留依赖，无需重新安装。脚本也支持传递 npm 参数：

```powershell
.\frontend.cmd ci          # 首次获取项目时安装锁定的依赖
.\frontend.cmd run build   # 类型检查与构建
.\frontend.cmd run lint    # 代码检查
.\frontend.cmd run preview # 预览构建产物
```

直接执行普通 `npm` 命令仍使用终端默认的 Node.js；请使用此脚本获得项目固定版本。

打开终端显示的地址，通常为 http://localhost:5173。

代码检查、构建等命令见 [前端说明](frontend/README.md)。后端接口与配置见 [后端说明](backend/README.md)。

## 启动后端

在根目录的另一个终端执行 `.\backend.cmd`。应用可独立启动；告警功能需配置 PostgreSQL，首次使用执行 `.\backend.cmd run db:migrate` 和 `.\backend.cmd run db:seed`。默认健康检查地址为 http://127.0.0.1:3000/api/health 。后端从数据库读取模拟告警列表与详情，真实模型调用与模拟手册检索已接入；在 backend/.env 填写供应商密钥和确切模型 ID 后重启后端即可验证。

## 项目进度

当前完成情况、已知问题和下一步见 [项目进度](docs/project-progress.md)。
