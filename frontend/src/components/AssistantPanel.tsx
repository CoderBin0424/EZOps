import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Alarm } from "../data/alarms";
import { chat, getModels } from "../lib/api";
import type { ChatResult, ModelOption } from "../lib/api";
import { Icon } from "./Icon";
import { Markdown } from "./Markdown";

type Message = {
  role: "user" | "assistant";
  text: string;
  result?: ChatResult;
};
type Props = {
  alarm?: Alarm;
  open: boolean;
  onClose: () => void;
  onClearAlarm: () => void;
  analysisRequest: number;
};
type Pending = { key: string; controller: AbortController };
const emptyMessages: Message[] = [];

export function AssistantPanel({
  alarm,
  open,
  onClose,
  onClearAlarm,
  analysisRequest,
}: Props) {
  const [conversations, setConversations] = useState<Record<string, Message[]>>(
    {},
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [selectedModels, setSelectedModels] = useState<Record<string, string>>(
    {},
  );
  const [models, setModels] = useState<ModelOption[]>([]);
  const [defaultModel, setDefaultModel] = useState("kimi");
  const [modelsError, setModelsError] = useState("");
  const [modelsLoading, setModelsLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pendingKey, setPendingKey] = useState<string>();
  const [steps, setSteps] = useState<string[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const pending = useRef<Pending | null>(null);
  const lastAnalysis = useRef(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const previousView = useRef({ key: '', count: 0 });
  const key = alarm?.id ?? "general";
  const messages = conversations[key] ?? emptyMessages;
  const draft = drafts[key] ?? "";
  const selectedModel = selectedModels[key] ?? defaultModel;
  const model = models.find((item) => item.id === selectedModel);
  const busy = pendingKey !== undefined;
  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);

  useEffect(() => {
    const controller = new AbortController();
    setModelsLoading(true);
    setModelsError("");
    getModels(controller.signal)
      .then((data) => {
        setModels(data.items);
        setDefaultModel(
          data.items.find(
            (item) => item.id === data.defaultModel && item.configured,
          )?.id ??
            data.items.find((item) => item.configured)?.id ??
            data.defaultModel,
        );
      })
      .catch((error) => {
        if (!controller.signal.aborted) setModelsError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setModelsLoading(false);
      });
    return () => controller.abort();
  }, [reload]);
  useEffect(
    () => () => {
      pending.current?.controller.abort();
    },
    [],
  );
  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
  }, [key, open]);
  useEffect(() => {
    const container = scrollRef.current;
    if (!open || !container) return;
    if (previousView.current.key !== key) container.scrollTop = 0;
    else if (messages.length > previousView.current.count) container.scrollTop = container.scrollHeight;
    previousView.current = { key, count: messages.length };
  }, [messages.length, open, key]);

  const requestReply = useCallback(async (question: string, mode: "chat" | "analysis") => {
    if (pending.current) return;
    if (!model?.configured) {
      setErrors((previous) => ({
        ...previous,
        [key]:
          "该模型尚未配置。请在 backend/.env 填写对应 API_KEY 和 MODEL_NAME，重启后端后点击“刷新模型配置”。",
      }));
      return;
    }
    const controller = new AbortController();
    pending.current = { key, controller };
    setPendingKey(key);
    setSteps(["正在连接智维助手"]);
    setElapsed(0);
    setErrors((previous) => ({ ...previous, [key]: "" }));
    // Keep only complete user/assistant pairs, and bound the request size.
    const history = messages
      .slice(-6)
      .map((message) => ({
        role: message.role,
        content: (
          message.text +
          (message.result?.report
            ? "\n报告：" + JSON.stringify(message.result.report)
            : "")
        ).slice(0, 5000),
      }));
    if (mode === "chat") {
      setConversations((previous) => ({
        ...previous,
        [key]: [...(previous[key] ?? []), { role: "user", text: question }],
      }));
      setDrafts((previous) => ({ ...previous, [key]: "" }));
    }
    try {
      const result = await chat(
        {
          message: question,
          modelId: selectedModel,
          mode,
          alarmId: alarm?.id,
          history: mode === "analysis" ? [] : history,
        },
        controller.signal,
        (message) => {
          if (!controller.signal.aborted) setSteps((previous) => [...previous, message]);
        },
      );
      if (controller.signal.aborted) return;
      setConversations((previous) => ({
        ...previous,
        [key]: [
          ...(previous[key] ?? []),
          ...(mode === "analysis"
            ? [{ role: "user" as const, text: question }]
            : []),
          { role: "assistant" as const, text: result.answer, result },
        ],
      }));
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        [key]: controller.signal.aborted
          ? "已停止生成，可以重新发送或分析。"
          : error instanceof Error
            ? error.message
            : "请求失败，请重试。",
      }));
    } finally {
      if (pending.current?.controller === controller) {
        pending.current = null;
        setPendingKey(undefined);
      }
    }
  }, [model?.configured, key, messages, selectedModel, alarm?.id]);

  // The explicit list click triggers one analysis, independent of React StrictMode effect replay.
  useEffect(() => {
    if (
      !open ||
      !alarm ||
      !analysisRequest ||
      modelsLoading ||
      busy ||
      lastAnalysis.current === analysisRequest
    )
      return;
    lastAnalysis.current = analysisRequest;
    if (!conversations[alarm.id]?.length)
      void requestReply(
        "请分析这条告警，给出可能原因、依据及检查建议。",
        "analysis",
      );
  }, [analysisRequest, modelsLoading, open, alarm, busy, conversations, requestReply]);

  function send(event: FormEvent) {
    event.preventDefault();
    if (draft.trim() && !busy) void requestReply(draft.trim(), "chat");
  }
  function newConversation() {
    setConversations((previous) => ({ ...previous, general: [] }));
    setDrafts((previous) => ({ ...previous, general: "" }));
    setErrors((previous) => ({ ...previous, general: "" }));
    onClearAlarm();
  }

  return (
    <aside
      className="assistant-panel"
      aria-label="AI 助手"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <header className="assistant-header">
        <div className="assistant-symbol">
          <Icon name="spark" />
        </div>
        <div>
          <h2>智维助手</h2>
          <p>告警分析 · 知识问答 · 日常聊天</p>
        </div>
        <button
          className="icon-button close-assistant"
          onClick={onClose}
          aria-label="关闭 AI 助手"
        >
          <Icon name="close" />
        </button>
      </header>
      <div className="demo-notice">
        <span className="small-dot" />
        模拟设备 / 手册 · 回答由所选模型生成
      </div>
      <div className="assistant-tools">
        <button disabled={busy} onClick={newConversation}>
          新对话
        </button>
        <button
          disabled={busy || modelsLoading}
          onClick={() => setReload((value) => value + 1)}
        >
          刷新模型配置
        </button>
      </div>
      <div className="chat-scroll" ref={scrollRef}>
        {alarm && (
          <div className="context-card">
            <span className="overline">当前关联告警</span>
            <strong>{alarm.device}</strong>
            <p>
              {alarm.title} / {alarm.id}
            </p>
            <div className="context-actions">
              <button
                disabled={busy}
                onClick={() =>
                  void requestReply(
                    "请重新分析这条告警，提供可能原因、依据及检查建议。",
                    "analysis",
                  )
                }
              >
                重新分析
              </button>
              <button disabled={busy} onClick={onClearAlarm}>
                取消关联
              </button>
            </div>
          </div>
        )}
        {!alarm && !messages.length && (
          <div className="assistant-welcome">
            <div className="welcome-symbol">
              <Icon name="spark" size={30} />
            </div>
            <h3>你好，我是智维助手</h3>
            <p>
              可以查询运维手册，也可以聊聊日常。
              <br />
              从列表选择告警，开始设备分析。
            </p>
          </div>
        )}
        {modelsLoading && (
          <p className="request-status" role="status">
            正在读取模型配置…
          </p>
        )}
        {modelsError && (
          <p className="request-error" role="alert">
            {modelsError}
          </p>
        )}
        {!modelsLoading && !modelsError && !model?.configured && (
          <p className="request-status">
            当前模型未配置：请填写后端 .env
            中的密钥和模型名，重启后端后刷新模型配置。
          </p>
        )}
        <div aria-live="polite" aria-relevant="additions">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`message ${message.role === "user" ? "user-message" : "assistant-message"}`}
            >
              {message.result && (
                <div className="message-model">
                  {message.result.provider} / {message.result.model} ·{" "}
                  {new Date(message.result.generatedAt).toLocaleTimeString(
                    "zh-CN",
                  )}
                </div>
              )}
              {message.role === "assistant" ? (
                <Markdown>{message.text}</Markdown>
              ) : (
                message.text
              )}
              {message.result?.report && (
                <div className="report">
                  <h3>分析摘要</h3>
                  <p>{message.result.report.summary}</p>
                  {message.result.report.causes.map((cause, i) => (
                    <section key={i}>
                      <h3>
                        {i + 1}. {cause.cause}
                      </h3>
                      <p>依据：{cause.evidence}</p>
                      <h4>建议核查</h4>
                      <ul>
                        {cause.checks.map((value, n) => (
                          <li key={n}>{value}</li>
                        ))}
                      </ul>
                      <h4>处理建议</h4>
                      <ul>
                        {cause.actions.map((value, n) => (
                          <li key={n}>{value}</li>
                        ))}
                      </ul>
                    </section>
                  ))}
                  <h3>仍需补充</h3>
                  <ul>
                    {message.result.report.missingData.map((value, n) => (
                      <li key={n}>{value}</li>
                    ))}
                  </ul>
                  <p className="report-note">{message.result.report.safety}</p>
                </div>
              )}
              {message.result && message.result.sources.length > 0 && (
                <div className="source-list">
                  <p>引用模拟手册</p>
                  {message.result.sources.map((source) => (
                    <details key={source.id}>
                      <summary>
                        {source.id} · {source.title} · v{source.version}
                      </summary>
                      <div>
                        <Markdown>{source.content}</Markdown>
                      </div>
                    </details>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        {pendingKey === key && (
          <div className="generation-progress">
            <div className="generation-current" role="status">
              <span className="progress-spinner" aria-hidden="true" />
              <span>{steps.at(-1)}…</span>
            </div>
            <div className="generation-meta">已用时 {elapsed} 秒 · 可随时停止</div>
            <details>
              <summary>查看处理过程</summary>
              <ol>{steps.map((step, index) => <li key={index}>{index < steps.length - 1 ? "✓ " : "◌ "}{step}</li>)}</ol>
            </details>
            {elapsed >= 30 && <p className="generation-meta">模型暂未返回完整回答，仍在等待响应。</p>}
          </div>
        )}
        {busy && pendingKey !== key && (
          <p className="request-status">另一个会话正在生成，请等待或停止。</p>
        )}
        {errors[key] && (
          <p className="request-error" role="alert">
            {errors[key]}
          </p>
        )}
      </div>
      <form className="chat-composer" onSubmit={send}>
        <label className="sr-only" htmlFor="chat-input">
          输入你的问题
        </label>
        <textarea
          id="chat-input"
          ref={inputRef}
          value={draft}
          disabled={busy}
          maxLength={4000}
          rows={2}
          placeholder={
            alarm ? "继续追问这条告警…" : "问问手册知识，或聊点别的…"
          }
          onChange={(event) =>
            setDrafts((previous) => ({
              ...previous,
              [key]: event.target.value,
            }))
          }
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <div className="composer-bottom">
          <span className="composer-hint">Enter 发送 · Shift + Enter 换行</span>
          <div className="composer-actions">
            <label className="model-picker">
              <span className="sr-only">选择模型</span>
              <select
                value={selectedModel}
                disabled={busy || modelsLoading || !models.length}
                onChange={(event) =>
                  setSelectedModels((previous) => ({
                    ...previous,
                    [key]: event.target.value,
                  }))
                }
              >
                {!models.length && (
                  <option value={selectedModel}>加载模型</option>
                )}
                {models.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                    {item.configured ? "" : "（未配置）"}
                  </option>
                ))}
              </select>
              <span className="model-chevron" aria-hidden="true" />
            </label>
            {busy ? (
              <button
                type="button"
                className="stop-button"
                onClick={() => pending.current?.controller.abort()}
              >
                停止
              </button>
            ) : (
              <button
                className="send-button"
                type="submit"
                disabled={!draft.trim() || !model?.configured}
                aria-label="发送消息"
              >
                <Icon name="send" size={18} />
              </button>
            )}
          </div>
        </div>
      </form>
    </aside>
  );
}
