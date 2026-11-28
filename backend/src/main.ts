import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createApp } from "./app";

async function bootstrap() {
  const app = await createApp();
  const config = app.get(ConfigService);
  await app.listen(
    config.getOrThrow<number>("PORT"),
    config.getOrThrow<string>("HOST"),
  );
  Logger.log(`Backend ready: ${await app.getUrl()}/api/health`, "Bootstrap");
}

void bootstrap().catch(() => {
  Logger.error(
    "Backend startup failed. Check configuration and port availability.",
    "Bootstrap",
  );
  process.exitCode = 1;
});
