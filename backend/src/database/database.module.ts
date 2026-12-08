import { Controller, Get, Injectable, Logger, Module, OnModuleDestroy, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Pool, PoolClient } from "pg";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool?: Pool;
  constructor(config: ConfigService) {
    if (!config.get<boolean>("DB_ENABLED")) return;
    this.pool = new Pool({
      host: config.getOrThrow<string>("DB_HOST"),
      port: config.getOrThrow<number>("DB_PORT"),
      database: config.getOrThrow<string>("DB_NAME"),
      user: config.getOrThrow<string>("DB_USER"),
      password: config.getOrThrow<string>("DB_PASSWORD"),
      max: 5,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      statement_timeout: 5000,
      query_timeout: 6000,
    });
    this.pool.on("error", () => Logger.warn("Database idle connection failed.", "Database"));
  }
  async check() {
    if (!this.pool) throw new ServiceUnavailableException("数据库尚未启用，请配置 DB_* 连接信息。");
    try {
      await this.pool.query("SELECT 1");
      return { status: "ok", database: "connected" };
    } catch {
      throw new ServiceUnavailableException("数据库连接失败，请检查服务状态、DB_* 配置及账号权限。");
    }
  }
  async withClient<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    if (!this.pool) throw new ServiceUnavailableException("数据库尚未启用。");
    const client = await this.pool.connect();
    try { return await work(client); }
    finally { client.release(); }
  }
  async onModuleDestroy() { await this.pool?.end(); }
}

@Controller("health/database")
class DatabaseController {
  constructor(private readonly database: DatabaseService) {}
  @Get() check() { return this.database.check(); }
}

@Module({ providers: [DatabaseService], controllers: [DatabaseController], exports: [DatabaseService] })
export class DatabaseModule {}
