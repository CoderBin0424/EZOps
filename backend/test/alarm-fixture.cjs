const { DatabaseService } = require("../dist/database/database.module");
const { seedRows } = require("../scripts/seed-data.cjs");

function installAlarmFixture(app) {
  const rows = seedRows.map(row => ({
    id: row.event_code, device: row.name, code: row.code, location: row.location,
    title: row.title, severity: row.severity, reading: row.reading,
    alarmType: row.alarm_type, observations: row.observations, dataSource: "mock",
  }));
  rows[2].observations = ["测试库独有观测"];
  app.get(DatabaseService).withClient = async work => work({
    query: async (_, params) => ({
      rows: rows.filter(row => params.length === 1
        ? row.id === params[0]
        : (!params[0] || row.severity === params[0]) && row.code.includes(params[1])),
    }),
  });
}

module.exports = { installAlarmFixture };
