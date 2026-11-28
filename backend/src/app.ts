import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { AppModule } from "./app.module";

export async function createApp() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.setGlobalPrefix("api");
  app.enableCors({
    origin: config.get<string[]>("CORS_ORIGINS"),
    methods: ["GET", "POST", "OPTIONS"],
  });
  app.enableShutdownHooks();
  return app;
}
