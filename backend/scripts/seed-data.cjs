const { alarms } = require('../dist/alarms/alarms.mock');
const types = {
  'AL-001': ['pump', 'pressure_low'], 'AL-002': ['pump', 'motor_temperature_high'],
  'AL-003': ['meter', 'communication_offline'], 'AL-004': ['ahu', 'return_temperature_high'],
  'AL-005': ['pump', 'current_fluctuation'], 'AL-006': ['meter', 'sampling_delay'],
};
const snapshotDate = '2026-11-28';
const seedRows = alarms.map(alarm => {
  if (!types[alarm.id]) throw new Error('Missing seed type mapping');
  return {
    code: alarm.code, name: alarm.device, device_type: types[alarm.id][0], location: alarm.location,
    event_code: alarm.id, alarm_type: types[alarm.id][1], severity: alarm.severity,
    title: alarm.title, reading: alarm.reading,
    occurred_at: new Date(`${snapshotDate}T${alarm.time}+08:00`).toISOString(),
    observations: alarm.id === 'AL-003' ? [
      '同网关两块其他电表也连续五分钟未更新（模拟）',
      '网关心跳同期中断（模拟）', '现场供电与设备本地运行状态未知',
    ] : ['暂无历史曲线、现场表计或设备厂家资料'],
  };
});
module.exports = { seedRows, snapshotDate };
