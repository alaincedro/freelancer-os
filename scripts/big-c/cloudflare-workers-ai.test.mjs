import test from "node:test";
import assert from "node:assert/strict";
import {
  CLOUDFLARE_DEFAULT_MODEL,
  createCloudflareWorkersAIProvider,
  ProviderConfigurationError,
} from "./cloudflare-workers-ai.mjs";

const accountId = "a".repeat(32);
const apiToken = "test-token-never-log";

test("uses Cloudflare's OpenAI-compatible chat completions endpoint", async () => {
  let request;
  const provider = createCloudflareWorkersAIProvider({
    accountId,
    apiToken,
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "ready" } }] }) };
    },
  });

  const result = await provider.chatCompletion({
    messages: [{ role: "user", content: "Check provider connectivity." }],
    tools: [{ type: "function", function: { name: "read_file", parameters: { type: "object" } } }],
  });

  assert.equal(request.url, "https://api.cloudflare.com/client/v4/accounts/" + accountId + "/ai/v1/chat/completions");
  assert.equal(request.options.method, "POST");
  assert.equal(request.options.headers.authorization, "Bearer " + apiToken);
  const body = JSON.parse(request.options.body);
  assert.equal(body.model, CLOUDFLARE_DEFAULT_MODEL);
  assert.deepEqual(body.chat_template_kwargs, { enable_thinking: false });
  assert.equal(body.tools[0].function.name, "read_file");
  assert.equal(result.choices[0].message.content, "ready");
});

test("normalizes Cloudflare's wrapped result response", async () => {
  const provider = createCloudflareWorkersAIProvider({
    accountId,
    apiToken,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ success: true, result: { choices: [{ message: { content: "wrapped" } }] } }),
    }),
  });
  const result = await provider.chatCompletion({ messages: [{ role: "user", content: "hello" }] });
  assert.equal(result.choices[0].message.content, "wrapped");
});

test("rejects missing or malformed credentials before making a request", () => {
  assert.throws(() => createCloudflareWorkersAIProvider({ accountId }), ProviderConfigurationError);
  assert.throws(() => createCloudflareWorkersAIProvider({ accountId: "bad", apiToken }), ProviderConfigurationError);
});

test("does not include the API token in provider error messages", async () => {
  const provider = createCloudflareWorkersAIProvider({
    accountId,
    apiToken,
    fetchImpl: async () => ({
      ok: false,
      status: 403,
      json: async () => ({ errors: [{ message: "Permission denied" }] }),
    }),
  });
  await assert.rejects(
    provider.chatCompletion({ messages: [{ role: "user", content: "hello" }] }),
    (error) => error.message.includes("403") && !error.message.includes(apiToken),
  );
});

test("bounds completion tokens and validates messages", async () => {
  const provider = createCloudflareWorkersAIProvider({ accountId, apiToken, fetchImpl: async () => { throw new Error("must not call"); } });
  await assert.rejects(provider.chatCompletion({ messages: [] }), /At least one chat message/);
  await assert.rejects(provider.chatCompletion({ messages: [{ role: "user", content: "x" }], max_completion_tokens: 9000 }), /1 to 8192/);
});

test("passes JSON response mode and allows explicit thinking configuration", async () => {
  let body;
  const provider = createCloudflareWorkersAIProvider({
    accountId,
    apiToken,
    fetchImpl: async (_url, options) => {
      body = JSON.parse(options.body);
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "{}" } }] }) };
    },
  });
  await provider.chatCompletion({
    messages: [{ role: "user", content: "Return JSON." }],
    response_format: { type: "json_object" },
  });
  assert.deepEqual(body.chat_template_kwargs, { enable_thinking: false });
  assert.deepEqual(body.response_format, { type: "json_object" });
});
