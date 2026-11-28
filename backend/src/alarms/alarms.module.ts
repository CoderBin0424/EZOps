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
import { alarms } from "./alarms.mock";

@Injectable()
export class AlarmsService {
  list(severity?: string, query?: string) {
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
    const keyword = query?.trim().toLowerCase() ?? "";
    const items = alarms.filter(
      (alarm) =>
        (!severity || alarm.severity === severity) &&
        `${alarm.device} ${alarm.code} ${alarm.title} ${alarm.location}`
          .toLowerCase()
          .includes(keyword),
    );
    return {
      items,
      total: items.length,
      dataSource: "mock",
      snapshotDate: "2026-11-28",
    };
  }

  get(id: string) {
    const alarm = alarms.find((item) => item.id === id);
    if (!alarm) throw new NotFoundException("Alarm not found");
    return { ...alarm, dataSource: "mock", snapshotDate: "2026-11-28" };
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
  controllers: [AlarmsController],
  providers: [AlarmsService],
  exports: [AlarmsService],
})
export class AlarmsModule {}
