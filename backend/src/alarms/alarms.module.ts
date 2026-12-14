import {
  BadRequestException,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Query,
} from "@nestjs/common";
import { ServiceUnavailableException } from "@nestjs/common";
import { DatabaseModule, DatabaseService } from "../database/database.module";

type AlarmRow = {
  id: string;
  deviceId: string;
  device: string;
  code: string;
  location: string;
  alarmType: string;
  severity: string;
  title: string;
  reading: string;
  observations: string[];
  time: string;
  snapshotDate: string;
  dataSource: "mock" | "live";
};

const selectAlarm = `SELECT a.event_code AS id, d.id AS "deviceId",
  d.name AS device, d.code, d.location, a.alarm_type AS "alarmType",
  a.severity, a.title, a.reading, a.observations, a.data_source AS "dataSource",
  to_char(a.occurred_at AT TIME ZONE 'Asia/Shanghai', 'HH24:MI:SS') AS time,
  to_char(a.occurred_at AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM-DD') AS "snapshotDate"
  FROM public.alarm_events a JOIN public.devices d ON d.id = a.device_id`;

@Injectable()
export class AlarmsService {
  constructor(private readonly database: DatabaseService) {}

  private async query(sql: string, params: (string | null)[]) {
    try {
      return await this.database.withClient(async client =>
        (await client.query<AlarmRow>(sql, params)).rows,
      );
    } catch {
      throw new ServiceUnavailableException("告警数据暂时不可用，请检查数据库连接和表结构。");
    }
  }

  async list(severity?: string, query?: string) {
    if (
      severity !== undefined &&
      !["严重", "警告", "提示"].includes(severity)
    ) {
      throw new BadRequestException("severity must be 严重, 警告 or 提示");
    }
    if (
      query !== undefined &&
      (typeof query !== "string" || query.length > 100)
    ) {
      throw new BadRequestException(
        "q must be a string of at most 100 characters",
      );
    }
    const items = await this.query(
      `${selectAlarm}
       WHERE a.resolved_at IS NULL
         AND ($1::text IS NULL OR a.severity = $1)
         AND strpos(lower(concat_ws(' ', d.name, d.code, a.title, d.location)), lower($2::text)) > 0
       ORDER BY a.occurred_at DESC, a.event_code`,
      [severity ?? null, query?.trim() ?? ""],
    );
    const sources = new Set(items.map(item => item.dataSource));
    return {
      items,
      total: items.length,
      dataSource: sources.size > 1 ? "mixed" : items[0]?.dataSource ?? null,
      snapshotDate: items[0]?.snapshotDate ?? "",
    };
  }

  async get(id: string) {
    const [alarm] = await this.query(`${selectAlarm} WHERE a.event_code = $1`, [id]);
    if (!alarm) throw new NotFoundException("Alarm not found");
    return alarm;
  }
}

@Controller("alarms")
class AlarmsController {
  constructor(private readonly service: AlarmsService) {}

  @Get()
  list(@Query("severity") severity?: string, @Query("q") query?: string) {
    return this.service.list(severity, query);
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.service.get(id);
  }
}

@Module({
  imports: [DatabaseModule],
  controllers: [AlarmsController],
  providers: [AlarmsService],
  exports: [AlarmsService],
})
export class AlarmsModule {}
