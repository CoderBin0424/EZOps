export type Severity = "严重" | "警告" | "提示";
export type Alarm = {
  id: string;
  device: string;
  code: string;
  severity: Severity;
  title: string;
  location: string;
  time: string;
  reading: string;
  causes: string[];
  checks: string[];
};

// 固定演示快照，不代表现场数据或真实诊断结论。
export const alarms: Alarm[] = [
  {
    id: "AL-001",
    device: "循环水泵 01",
    code: "PUMP-01",
    severity: "严重",
    title: "出口压力偏低",
    location: "1 号能源站 · 1F",
    time: "10:42:36",
    reading: "出口压力 0.12 MPa，演示阈值 0.20 MPa",
    causes: ["入口供水不足或过滤器堵塞", "压力传感器读数异常"],
    checks: [
      "核对现场压力表与平台读数是否一致。",
      "由现场人员检查入口供水及过滤器状态，结合操作规程确认后续措施。",
    ],
  },
  {
    id: "AL-002",
    device: "冷却水泵 02",
    code: "PUMP-02",
    severity: "严重",
    title: "电机温度偏高",
    location: "1 号能源站 · 1F",
    time: "10:38:12",
    reading: "电机温度 86 °C，演示阈值 80 °C",
    causes: ["负载变化导致温升", "温度测点异常或散热不畅"],
    checks: [
      "核对温度测量值及近期负载变化。",
      "由现场人员检查散热条件，按设备规程确认处理方式。",
    ],
  },
  {
    id: "AL-003",
    device: "总进线电表",
    code: "METER-01",
    severity: "警告",
    title: "设备通信离线",
    location: "配电中心 · 1F",
    time: "10:31:08",
    reading: "演示数据：连续 5 分钟未收到采样",
    causes: ["采集网关或通信链路异常", "设备供电或通信配置异常"],
    checks: [
      "检查同一网关下其他设备是否同时离线。",
      "核对最后采样时间及网关状态，再安排现场检查。",
    ],
  },
  {
    id: "AL-004",
    device: "空调机组 01",
    code: "AHU-01",
    severity: "警告",
    title: "回风温度偏高",
    location: "综合办公楼 · 2F",
    time: "10:26:45",
    reading: "回风温度 29 °C，演示阈值 28 °C",
    causes: ["房间负荷或运行设定变化", "送风量不足或温度测点偏差"],
    checks: [
      "核对设定值、运行时段及现场温度。",
      "检查风量与过滤器信息，确认异常是否持续。",
    ],
  },
  {
    id: "AL-005",
    device: "循环水泵 03",
    code: "PUMP-03",
    severity: "警告",
    title: "运行电流波动",
    location: "2 号能源站 · 1F",
    time: "10:18:22",
    reading: "运行电流在 12–19 A 间变化，模拟数据",
    causes: ["运行工况或变频设定变化", "采样异常"],
    checks: [
      "对照频率、流量和电流趋势，确认是否为正常调节。",
      "核对采样质量，再由现场人员判断是否需要检查。",
    ],
  },
  {
    id: "AL-006",
    device: "支路电表 02",
    code: "METER-02",
    severity: "提示",
    title: "采样数据延迟",
    location: "综合办公楼 · 1F",
    time: "10:12:09",
    reading: "最近一次采样延迟 60 秒，模拟数据",
    causes: ["网络短时波动", "采集任务排队"],
    checks: [
      "查看采集网关状态及其他测点的延迟情况。",
      "观察后续采样是否恢复，保留发生时间供排查。",
    ],
  },
];
