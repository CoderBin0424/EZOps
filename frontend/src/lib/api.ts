import type { Alarm } from "../data/alarms";
export type ModelOption = {
  id: string;
  label: string;
  model: string;
  configured: boolean;
};
export type Source = {
  id: string;
  title: string;
  version: string;
  content: string;
};
export type Report = {
  summary: string;
  causes: {
    cause: string;
    evidence: string;
    checks: string[];
    actions: string[];
  }[];
  missingData: string[];
  safety: string;
};
export type ChatResult = {
  answer: string;
  model: string;
  provider: string;
  sources: Source[];
  report: Report | null;
  generatedAt: string;
};
export type HistoryMessage = { role: "user" | "assistant"; content: string };
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new Error("无法连接后端，请确认 backend 已启动。");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : `请求失败（${response.status}），请确认后端运行及代理配置。`,
    );
  if (!data) throw new Error("后端未返回有效数据。");
  return data as T;
}
export const getAlarms = (signal?: AbortSignal) =>
  request<{ items: Alarm[]; total: number; snapshotDate: string }>("/alarms", {
    signal,
  });
export const getModels = (signal?: AbortSignal) =>
  request<{ items: ModelOption[]; defaultModel: string }>("/ai/models", {
    signal,
  });
export const chat = async (
  body: {
    message: string;
    modelId: string;
    mode: "chat" | "analysis";
    alarmId?: string;
    history: HistoryMessage[];
  },
  signal: AbortSignal,
  onProgress: (message: string) => void,
): Promise<ChatResult> => {
  const response = await fetch("/api/ai/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message ?? `请求失败（${response.status}）`);
  }
  if (!response.body) throw new Error("无法读取生成进度。");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const chunk = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("连接已中断，未收到服务响应，请重试。")), 20000);
        }),
      ]).finally(() => clearTimeout(timer));
      if (chunk.done) throw new Error("连接提前结束，请重新发送。");
      buffer += decoder.decode(chunk.value, { stream: true });
      let end: number;
      while ((end = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 1);
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.type === "progress") onProgress(event.message);
        if (event.type === "error") throw new Error(event.message);
        if (event.type === "result") return event.result as ChatResult;
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
};
