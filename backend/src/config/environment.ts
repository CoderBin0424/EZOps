export function validateEnvironment(env: Record<string, unknown>) {
  const dbEnabled = env.DB_ENABLED === undefined ? Boolean(env.DB_NAME) : String(env.DB_ENABLED) === "true";
  if (env.DB_ENABLED !== undefined && !["true", "false"].includes(String(env.DB_ENABLED)))
    throw new Error("DB_ENABLED must be true or false");
  const dbPort = Number(env.DB_PORT ?? 5432);
  if (dbEnabled) {
    if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) throw new Error("Invalid DB_PORT");
    for (const name of ["DB_HOST", "DB_NAME", "DB_USER", "DB_PASSWORD"])
      if (typeof env[name] !== "string" || !(env[name] as string).trim()) throw new Error(`Missing ${name}`);
  }
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }
  const provider = env.LLM_PROVIDER ?? "kimi";
  if (provider !== "kimi" && provider !== "deepseek") {
    throw new Error("LLM_PROVIDER must be kimi or deepseek");
  }
  const origins = String(
    env.CORS_ORIGINS ?? "http://localhost:5173,http://127.0.0.1:5173",
  )
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (
    !origins.length ||
    origins.some((value) => {
      try {
        const url = new URL(value);
        return (
          !["http:", "https:"].includes(url.protocol) || url.origin !== value
        );
      } catch {
        return true;
      }
    })
  )
    throw new Error("CORS_ORIGINS must contain comma-separated HTTP origins");
  return {
    ...env,
    DB_ENABLED: dbEnabled,
    DB_PORT: dbPort,
    PORT: port,
    HOST: env.HOST ?? "127.0.0.1",
    LLM_PROVIDER: provider,
    CORS_ORIGINS: origins,
  };
}
