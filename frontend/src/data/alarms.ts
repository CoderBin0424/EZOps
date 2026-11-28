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
};
