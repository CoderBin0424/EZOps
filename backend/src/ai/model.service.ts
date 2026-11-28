import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

const providers = {
  kimi: {
    label: "Kimi",
    prefix: "MOONSHOT",
    base: "https://api.moonshot.cn/v1",
  },
  deepseek: {
    label: "DeepSeek",
    prefix: "DEEPSEEK",
    base: "https://api.deepseek.com",
  },
};
export type ModelId = keyof typeof providers;
export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

@Injectable()
export class ModelService {
  constructor(private readonly config: ConfigService) {}
  list() {
    return {
      defaultModel: this.config.get<string>("LLM_PROVIDER", "kimi"),
      items: Object.entries(providers).map(([id, provider]) => ({
        id,
        label: provider.label,
        model: this.config.get<string>(`${provider.prefix}_MODEL_NAME`, ""),
        configured: Boolean(
          this.config.get<string>(`${provider.prefix}_API_KEY`)?.trim() &&
          this.config.get<string>(`${provider.prefix}_MODEL_NAME`)?.trim(),
        ),
      })),
    };
  }
  async complete(id: ModelId, messages: ChatMessage[], signal: AbortSignal) {
    const provider = providers[id];
    const key = this.config.get<string>(`${provider.prefix}_API_KEY`)?.trim();
    const model = this.config
      .get<string>(`${provider.prefix}_MODEL_NAME`)
      ?.trim();
    if (!key || !model)
      throw new ServiceUnavailableException(
        `请在 backend/.env 配置 ${provider.prefix}_API_KEY 和 ${provider.prefix}_MODEL_NAME，并重启后端。`,
      );
    const base = this.config
      .get<string>(`${provider.prefix}_BASE_URL`, provider.base)
      .replace(/\/$/, "");
    let response: Response;
    try {
      response = await fetch(`${base}/chat/completions`, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.any([signal, AbortSignal.timeout(90000)]),
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          stream: false,
          max_tokens: 4096,
          response_format: { type: "json_object" },
        }),
      });
    } catch {
      throw new BadGatewayException(
        "模型连接失败、已取消或等待超时，请稍后重试。",
      );
    }
    if (!response.ok) {
      // Never forward upstream response bodies: they may contain sensitive configuration.
      await response.body?.cancel();
      throw new BadGatewayException(
        response.status === 429
          ? "模型调用限流，请稍后重试。"
          : `模型服务返回 ${response.status}，请检查密钥、模型名、额度和接口配置。`,
      );
    }
    const body = (await response.json().catch(() => null)) as {
      choices?: { finish_reason?: string; message?: { content?: string } }[];
    } | null;
    const choice = body?.choices?.[0];
    if (choice?.finish_reason !== "stop" || !choice.message?.content)
      throw new BadGatewayException("模型未完整返回结果，请重试。");
    return { content: choice.message.content, model, provider: id };
  }
}
