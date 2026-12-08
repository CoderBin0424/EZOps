CREATE TABLE devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(64) NOT NULL UNIQUE CHECK (btrim(code) <> ''),
  name varchar(200) NOT NULL CHECK (btrim(name) <> ''),
  device_type varchar(64) NOT NULL CHECK (btrim(device_type) <> ''),
  location varchar(300) NOT NULL CHECK (btrim(location) <> ''),
  data_source varchar(16) NOT NULL CHECK (data_source IN ('mock', 'live')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE alarm_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_code varchar(64) NOT NULL UNIQUE CHECK (btrim(event_code) <> ''),
  device_id uuid NOT NULL REFERENCES devices(id) ON DELETE RESTRICT,
  alarm_type varchar(64) NOT NULL CHECK (btrim(alarm_type) <> ''),
  severity varchar(8) NOT NULL CHECK (severity IN ('严重', '警告', '提示')),
  title varchar(300) NOT NULL CHECK (btrim(title) <> ''),
  reading text NOT NULL CHECK (btrim(reading) <> ''),
  observations jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(observations) = 'array'),
  occurred_at timestamptz NOT NULL,
  resolved_at timestamptz,
  data_source varchar(16) NOT NULL CHECK (data_source IN ('mock', 'live')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (resolved_at IS NULL OR resolved_at >= occurred_at)
);

-- A still-active alarm is one event; recovery permits a new occurrence.
CREATE UNIQUE INDEX alarm_events_active_device_type
  ON alarm_events (device_id, alarm_type) WHERE resolved_at IS NULL;
CREATE INDEX alarm_events_device_occurred ON alarm_events (device_id, occurred_at DESC);
CREATE INDEX alarm_events_occurred ON alarm_events (occurred_at DESC);

COMMENT ON TABLE devices IS '设备档案，code 为稳定设备编号，data_source 区分模拟与现场数据';
COMMENT ON TABLE alarm_events IS '告警事件；resolved_at 为空表示未恢复，恢复后再次触发为新事件';
COMMENT ON COLUMN alarm_events.observations IS '采集或人工提供的观测事实，不存 AI 推测原因';
