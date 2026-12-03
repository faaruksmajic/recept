import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { createClaudeRecognizer, createFakeRecognizer, type MessagesClient } from "@/ai/recognize";
import { SEED_DISHES } from "@/data/dishes";

function clientReturning(result: unknown): MessagesClient {
  return { parse: async () => result } as unknown as MessagesClient;
}
function clientThrowing(error: unknown): MessagesClient {
  return {
    parse: async () => {
      throw error;
    },
  } as unknown as MessagesClient;
}

const okItems = { items: [{ dishId: "hljeb", name: "hljeb", unit: "kriška", quantity: 2, estimate: null }] };

describe("Claude recognizer", () => {
  it("returns the parsed items", async () => {
    const r = createClaudeRecognizer(
      clientReturning({ stop_reason: "end_turn", parsed_output: okItems, usage: { input_tokens: 10, output_tokens: 5 } }),
    );
    const result = await r.recognize({ text: "dvije kriške hljeba" }, SEED_DISHES);
    expect(result).toMatchObject({ ok: true, items: okItems.items });
  });

  it("reports a refusal as refused", async () => {
    const r = createClaudeRecognizer(clientReturning({ stop_reason: "refusal", parsed_output: null }));
    expect(await r.recognize({ text: "x" }, SEED_DISHES)).toEqual({ ok: false, error: "refused" });
  });

  it("reports no items as empty", async () => {
    const r = createClaudeRecognizer(clientReturning({ stop_reason: "end_turn", parsed_output: { items: [] } }));
    expect(await r.recognize({ text: "x" }, SEED_DISHES)).toEqual({ ok: false, error: "empty" });
  });

  it("reports a timeout as timeout", async () => {
    const r = createClaudeRecognizer(clientThrowing(new Anthropic.APIConnectionTimeoutError()));
    expect(await r.recognize({ text: "x" }, SEED_DISHES)).toEqual({ ok: false, error: "timeout" });
  });

  it("reports a server error as api_error", async () => {
    const r = createClaudeRecognizer(
      clientThrowing(new Anthropic.InternalServerError(500, { error: "x" }, "boom", new Headers())),
    );
    expect(await r.recognize({ text: "x" }, SEED_DISHES)).toEqual({ ok: false, error: "api_error" });
  });
});

describe("fake recognizer", () => {
  it("reads a sentence into base dishes with quantities", async () => {
    const result = await createFakeRecognizer().recognize({ text: "grah i dva hljeba" }, SEED_DISHES);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.items.map((i) => [i.dishId, i.quantity])).toEqual([
      ["grah-sa-suhim-mesom", 1],
      ["hljeb", 2],
    ]);
  });

  it("returns an estimate for a dish that is not in the base", async () => {
    const result = await createFakeRecognizer().recognize({ text: "tufahija" }, SEED_DISHES);
    expect(result.ok && result.items[0]).toMatchObject({ dishId: null, name: "Tufahija" });
  });

  it("returns empty for 'ništa'", async () => {
    expect(await createFakeRecognizer().recognize({ text: "ništa" }, SEED_DISHES)).toEqual({ ok: false, error: "empty" });
  });
});

describe("getRecognizer", () => {
  it("reports recognition as unavailable in production without an API key, never faking results", async () => {
    vi.resetModules();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DOMACA_STORE", "");
    vi.stubEnv("DATABASE_URL", "postgres://db");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("AUTH_SECRET", "s".repeat(32));
    vi.stubEnv("APP_PASSWORD", "lozinka123");
    const { getRecognizer } = await import("@/ai");
    expect(await getRecognizer().recognize({ text: "grah" }, SEED_DISHES)).toEqual({ ok: false, error: "unavailable" });
    vi.unstubAllEnvs();
  });
});
