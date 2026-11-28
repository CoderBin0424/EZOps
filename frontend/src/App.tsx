import { useEffect, useRef, useState } from "react";
import { getAlarms } from "./lib/api";
import type { Alarm, Severity } from "./data/alarms";
import { AssistantPanel } from "./components/AssistantPanel";
import { CampusScene } from "./components/CampusScene";
import { Icon } from "./components/Icon";
import "./App.css";

const filters = ["全部", "严重", "警告", "提示"] as const;

function App() {
  const [now, setNow] = useState(() => new Date());
  const [filter, setFilter] = useState<"全部" | Severity>("全部");
  const [query, setQuery] = useState("");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [selectedAlarm, setSelectedAlarm] = useState<Alarm>();
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [snapshotDate, setSnapshotDate] = useState("");
  const [analysisRequest, setAnalysisRequest] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getAlarms(controller.signal)
      .then((data) => {
        setAlarms(data.items);
        setSnapshotDate(data.snapshotDate);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reload]);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const visibleAlarms = alarms.filter(
    (alarm) =>
      (filter === "全部" || alarm.severity === filter) &&
      `${alarm.device} ${alarm.title} ${alarm.location} ${alarm.code}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function closeAssistant() {
    setAssistantOpen(false);
    lastTrigger.current?.focus();
  }

  return (
    <main className={`workspace ${assistantOpen ? "assistant-open" : ""}`}>
      <CampusScene />
      <header className="topbar">
        <div className="brand">
          <img src="/logo.svg" alt="" width="44" height="44" />
          <div>
            <h1>
              能源智维<span>EZOps</span>
            </h1>
            <p>智慧能源 · 看见每一处运行</p>
          </div>
        </div>
        <div className="header-right">
          <span className="preview-badge">交互演示</span>
          <div className="clock">
            <time dateTime={now.toISOString()}>
              {now.toLocaleTimeString("zh-CN", {
                hour12: false,
                timeZone: "Asia/Shanghai",
              })}
            </time>
            <span>
              {now.toLocaleDateString("zh-CN", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                weekday: "long",
                timeZone: "Asia/Shanghai",
              })}{" "}
              · 北京时间
            </span>
          </div>
        </div>
      </header>
      <div className="page-content">
        <div className="page-heading">
          <div>
            <div className="breadcrumb">
              能源智维 <span>/</span> 园区运行
            </div>
            <h2>从异常出发，让运维更有据可循。</h2>
          </div>
          <span className="scene-label">
            <span className="small-dot" />
            智慧能源示范园区
          </span>
        </div>
        <section className="alarm-panel" aria-labelledby="alarm-title">
          <header className="panel-header">
            <div>
              <span className="section-kicker">ALARM CENTER</span>
              <h2 id="alarm-title">
                告警列表 <span className="count-badge">{alarms.length}</span>
              </h2>
            </div>
            <span className="snapshot-label">模拟数据快照</span>
          </header>
          <div className="alarm-toolbar">
            <div className="filter-tabs" aria-label="告警等级筛选">
              {filters.map((item) => (
                <button
                  key={item}
                  className={filter === item ? "active" : ""}
                  aria-pressed={filter === item}
                  onClick={() => setFilter(item)}
                >
                  {item}
                  <span>
                    {item === "全部"
                      ? alarms.length
                      : alarms.filter((alarm) => alarm.severity === item)
                          .length}
                  </span>
                </button>
              ))}
            </div>
            <label className="search-box">
              <Icon name="search" size={16} />
              <input
                aria-label="搜索设备、告警或位置"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索设备或告警"
              />
            </label>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>等级</th>
                  <th>设备 / 告警内容</th>
                  <th>所在位置</th>
                  <th>发生时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {visibleAlarms.map((alarm) => (
                  <tr
                    key={alarm.id}
                    className={
                      selectedAlarm?.id === alarm.id && assistantOpen
                        ? "selected-row"
                        : ""
                    }
                  >
                    <td>
                      <span className={`severity severity-${alarm.severity}`}>
                        <span />
                        {alarm.severity}
                      </span>
                    </td>
                    <td>
                      <strong className="device-name">{alarm.device}</strong>
                      <span className="alarm-description">{alarm.title}</span>
                    </td>
                    <td className="location-cell">{alarm.location}</td>
                    <td className="time-cell">
                      <time>{alarm.time}</time>
                    </td>
                    <td>
                      <button
                        className="analyze-button"
                        onClick={(event) => {
                          lastTrigger.current = event.currentTarget;
                          setSelectedAlarm(alarm);
                          setAnalysisRequest((value) => value + 1);
                          setAssistantOpen(true);
                        }}
                        aria-label={`分析${alarm.device}的${alarm.title}告警`}
                      >
                        <Icon name="spark" size={15} />
                        AI 分析
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {loading && (
              <div className="empty-state" role="status">
                正在从后端读取告警…
              </div>
            )}
            {loadError && (
              <div className="empty-state" role="alert">
                {loadError}
                <button onClick={() => { setLoading(true); setLoadError(''); setReload((value) => value + 1); }}>
                  重新加载
                </button>
              </div>
            )}
            {!loading && !loadError && visibleAlarms.length === 0 && (
              <div className="empty-state">
                没有找到匹配的告警
                <button
                  onClick={() => {
                    setQuery("");
                    setFilter("全部");
                  }}
                >
                  清除筛选
                </button>
              </div>
            )}
          </div>
          <footer className="panel-footer">
            <span>
              显示 {visibleAlarms.length} 条，共 {alarms.length} 条告警
            </span>
            <span>模拟快照 {snapshotDate || "—"}</span>
          </footer>
        </section>
      </div>
      <div hidden={!assistantOpen} className="assistant-container">
        <AssistantPanel
          alarm={selectedAlarm}
          open={assistantOpen}
          onClose={closeAssistant}
          analysisRequest={analysisRequest}
          onClearAlarm={() => setSelectedAlarm(undefined)}
        />
      </div>
      <footer className="scene-footer">
        <span className="footer-line" />
        <span>园区场景预览</span>
        <span className="footer-divider">/</span>
        <span>静态图片 · 非实时监控</span>
      </footer>
      <button
        className="assistant-launcher"
        aria-label={assistantOpen ? "收起 AI 助手" : "打开 AI 助手"}
        aria-expanded={assistantOpen}
        onClick={(event) => {
          if (assistantOpen) closeAssistant();
          else {
            lastTrigger.current = event.currentTarget;
            setAssistantOpen(true);
          }
        }}
      >
        <span className="launcher-icon">
          <Icon name={assistantOpen ? "close" : "spark"} size={24} />
        </span>
        <span>
          智维助手<small>AI ASSISTANT</small>
        </span>
        {!assistantOpen && <Icon name="chevron" size={16} />}
      </button>
    </main>
  );
}

export default App;
