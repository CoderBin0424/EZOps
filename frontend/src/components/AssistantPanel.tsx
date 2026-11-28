import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Alarm } from "../data/alarms";
import { Icon } from "./Icon";

type Message = { role: "user" | "assistant"; text: string };
type Props = { alarm?: Alarm; open: boolean; onClose: () => void };

export function AssistantPanel({ alarm, open, onClose }: Props) {
  const [conversations, setConversations] = useState<Record<string, Message[]>>(
    {},
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const previousView = useRef({ key: "", count: 0 });
  const key = alarm?.id ?? "general";
  const messages = conversations[key] ?? [];
  const draft = drafts[key] ?? "";
  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
  }, [key, open]);
  useEffect(() => {
    const container = scrollRef.current;
    if (!open || !container) return;
    if (previousView.current.key !== key) container.scrollTop = 0;
    else if (messages.length > previousView.current.count)
      container.scrollTop = container.scrollHeight;
    previousView.current = { key, count: messages.length };
  }, [messages.length, key, open]);

  function send(event: FormEvent) {
    event.preventDefault();
    const question = draft.trim();
    if (!question) return;
    const reply = alarm
      ? `这是关于「${alarm.device} · ${alarm.title}」的预设演示回复，并未分析你的问题。真实接入后，会结合当前告警与设备资料回答。当前可先参考上方检查清单；缺少现场读数、历史趋势和设备手册，无法确认原因。`
      : "这是预设演示回复，尚未连接真实 AI。你可以点击告警列表中的“AI 分析”，体验针对具体设备的报告与追问流程。";
    setConversations((previous) => ({
      ...previous,
      [key]: [
        ...(previous[key] ?? []),
        { role: "user", text: question },
        { role: "assistant", text: reply },
      ],
    }));
    setDrafts((previous) => ({ ...previous, [key]: "" }));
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
          <p>你的设备运维伙伴</p>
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
        演示模式 · 预设回复，未接入真实 AI
      </div>
      <div className="chat-scroll" ref={scrollRef}>
        {alarm ? (
          <>
            <div className="context-card">
              <span className="overline">当前分析对象</span>
              <strong>{alarm.device}</strong>
              <p>
                {alarm.title} <span> / {alarm.id}</span>
              </p>
            </div>
            <div className="message user-message">
              请帮我分析这条告警，并给出排查建议。
            </div>
            <div className="report">
              <div className="report-heading">
                <Icon name="spark" size={17} />
                <strong>告警分析 · 示例报告</strong>
              </div>
              <p>{alarm.reading}。以下为预设的可能原因，需现场核实。</p>
              <h3>可能原因</h3>
              {alarm.causes.map((cause, index) => (
                <p className="cause" key={cause}>
                  <span>0{index + 1}</span>
                  {cause}
                </p>
              ))}
              <h3>建议检查顺序</h3>
              <ol>
                {alarm.checks.map((check) => (
                  <li key={check}>{check}</li>
                ))}
              </ol>
              <p className="report-note">
                尚缺历史趋势与设备资料。此报告仅用于交互演示，不构成实际诊断。
              </p>
            </div>
          </>
        ) : (
          <div className="assistant-welcome">
            <div className="welcome-symbol">
              <Icon name="spark" size={30} />
            </div>
            <h3>你好，我是智维助手</h3>
            <p>
              从一条告警开始，
              <br />
              一起了解设备发生了什么。
            </p>
            <div className="welcome-tip">
              <Icon name="alarm" />
              <span>
                点击列表中的「AI 分析」
                <br />
                <small>查看示例报告并继续追问</small>
              </span>
            </div>
          </div>
        )}
        <div aria-live="polite" aria-relevant="additions">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`message ${message.role === "user" ? "user-message" : "assistant-message"}`}
            >
              {message.text}
            </div>
          ))}
        </div>
      </div>
      <form className="chat-composer" onSubmit={send}>
        <label className="sr-only" htmlFor="chat-input">
          输入你的问题
        </label>
        <textarea
          id="chat-input"
          ref={inputRef}
          value={draft}
          maxLength={1000}
          rows={2}
          placeholder={alarm ? "继续追问这条告警…" : "输入你的问题…"}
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
          <span>Enter 发送 · Shift + Enter 换行</span>
          <button
            className="send-button"
            type="submit"
            disabled={!draft.trim()}
            aria-label="发送消息"
          >
            <Icon name="send" size={18} />
          </button>
        </div>
      </form>
    </aside>
  );
}
