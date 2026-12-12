const DEFAULT_MODEL = "@cf/zai-org/glm-4.7-flash";
const API_ROOT = "https://api.cloudflare.com/client/v4/accounts";

export class ProviderConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ProviderConfigurationError";
  }
}

export function createCloudflareWorkersAIProvider({
  accountId,
  apiToken,
  model = DEFAULT_MODEL,
  fetchImpl = globalThis.fetch,
  timeoutMs = 30_000,
} = {}) {
  if (!accountId || !/^[a-z0-9]{32}$/i.test(accountId)) {
    throw new ProviderConfigurationError("A valid Cloudflare account ID is required.");
  }
  if (!apiToken || typeof apiToken !== "string") {
    throw new ProviderConfigurationError("A Cloudflare API token is required.");
  }
  if (!model || typeof model !== "string" || !model.startsWith("@cf/")) {
    throw new ProviderConfigurationError("The model must be a Cloudflare Workers AI model ID.");
  }
  if (typeof fetchImpl !== "function") {
    throw new ProviderConfigurationError("A fetch implementation is required.");
  }

  const endpoint = API_ROOT + "/" + encodeURIComponent(accountId) + "/ai/v1/chat/completions";

  return Object.freeze({
    model,
    async chatCompletion({ messages, tools, tool_choice = "auto", max_completion_tokens = 4096, temperature = 0.1, response_format, chat_template_kwargs = { enable_thinking: false } } = {}) {
      if (!Array.isArray(messages) || messages.length === 0) {
        throw new TypeError("At least one chat message is required.");
      }
      if (tools !== undefined && !Array.isArray(tools)) {
        throw new TypeError("Tools must be an array when supplied.");
      }
      if (!Number.isInteger(max_completion_tokens) || max_completion_tokens < 1 || max_completion_tokens > 8192) {
        throw new TypeError("max_completion_tokens must be an integer from 1 to 8192.");
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetchImpl(endpoint, {
          method: "POST",
          headers: {
            authorization: "Bearer " + apiToken,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages,
            ...(tools ? { tools, tool_choice } : {}),
            max_completion_tokens,
            temperature,
            chat_template_kwargs,
            ...(response_format ? { response_format } : {}),
          }),
          signal: controller.signal,
        });

        let payload;
        try {
          payload = await response.json();
        } catch {
          throw new Error("Cloudflare Workers AI returned an unreadable response.");
        }
        if (!response.ok) {
          const providerMessage = typeof payload?.errors?.[0]?.message === "string"
            ? payload.errors[0].message.slice(0, 300)
            : "request rejected";
          throw new Error("Cloudflare Workers AI request failed (" + response.status + "): " + providerMessage);
        }

        const result = payload?.result ?? payload;
        if (!Array.isArray(result?.choices)) {
          throw new Error("Cloudflare Workers AI response did not contain chat completion choices.");
        }
        return result;
      } finally {
        clearTimeout(timeout);
      }
    },
  });
}

export { DEFAULT_MODEL as CLOUDFLARE_DEFAULT_MODEL };
