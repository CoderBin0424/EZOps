export function validateEnvironment(env: Record<string, unknown>) {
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
    PORT: port,
    HOST: env.HOST ?? "127.0.0.1",
    LLM_PROVIDER: provider,
    CORS_ORIGINS: origins,
  };
}
