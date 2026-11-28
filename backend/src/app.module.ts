import { Controller, Get, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { join } from "node:path";
import { validateEnvironment } from "./config/environment";
import { AlarmsModule } from "./alarms/alarms.module";
import { AiModule } from "./ai/ai.module";

@Controller("health")
class HealthController {
  @Get()
  health() {
    return { status: "ok", service: "ezops-backend", dataSource: "mock" };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, "..", ".env"),
      validate: validateEnvironment,
    }),
    AlarmsModule,
    AiModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
