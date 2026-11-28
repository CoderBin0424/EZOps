// 临时验证配置：代理到本地假模型后端 3001，验证后删除。
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: { port: 5174, strictPort: true, proxy: { "/api": "http://127.0.0.1:3001" } },
});