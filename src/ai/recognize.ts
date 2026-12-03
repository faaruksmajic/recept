import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { normalizeDishName, searchDishes } from "@/domain/dishSearch";
import type { Dish } from "@/store/types";
import { systemPrompt } from "./prompt";
import { RecognitionSchema, type RecognizedItem } from "./schema";

export const RECOGNITION_MODEL = "claude-opus-5-5";

export type ImageMediaType = "image/jpeg" | "image/png" | "image/webp";
export type RecognizeInput = { text: string } | { imageBase64: string; mediaType: ImageMediaType };

export type RecognizeError = "refused" | "empty" | "timeout" | "api_error" | "unavailable";
export type RecognizeResult =
  | { ok: true; items: RecognizedItem[]; usage?: { input_tokens: number; output_tokens: number } }
  | { ok: false; error: RecognizeError };

export interface Recognizer {
  recognize(input: RecognizeInput, dishes: readonly Dish[]): Promise<RecognizeResult>;
}

/** The part of the SDK the recognizer uses; a real client's `beta.messages` fits it. */
export type MessagesClient = Pick<Anthropic["beta"]["messages"], "parse">;

function userContent(input: RecognizeInput): Anthropic.Beta.BetaContentBlockParam[] {
  if ("text" in input) return [{ type: "text", text: `Šta sam jeo: ${input.text}` }];
  return [
    { type: "image", source: { type: "base64", media_type: input.mediaType, data: input.imageBase64 } },
    { type: "text", text: "Prepoznaj obrok na slici." },
  ];
}

export function createClaudeRecognizer(client: MessagesClient): Recognizer {
  return {
    async recognize(input, dishes) {
      try {
        const message = await client.parse({
          model: RECOGNITION_MODEL,
          max_tokens: 4000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: systemPrompt(dishes),
          messages: [{ role: "user", content: userContent(input) }],
          output_config: { effort: "low", format: betaZodOutputFormat(RecognitionSchema) },
        });
        if (message.stop_reason === "refusal") return { ok: false, error: "refused" };
        const items = message.parsed_output?.items ?? [];
        if (items.length === 0) return { ok: false, error: "empty" };
        return { ok: true, items, usage: message.usage };
      } catch (error) {
        if (error instanceof Anthropic.APIConnectionTimeoutError) return { ok: false, error: "timeout" };
        // Logged so a lasting failure (bad key, retired model) shows in the server logs; never the photo or text.
        console.error("meal recognition failed", error instanceof Anthropic.APIError ? { status: error.status, name: error.name } : error);
        return { ok: false, error: "api_error" };
      }
    },
  };
}

/** A short timeout and one retry, so a slow call reaches the manual list quickly. */
export function claudeRecognizerFromKey(apiKey: string): Recognizer {
  return createClaudeRecognizer(new Anthropic({ apiKey, timeout: 20_000, maxRetries: 1 }).beta.messages);
}

const NUMBER_WORDS: Record<string, number> = {
  pola: 0.5, jedan: 1, jedna: 1, jedno: 1, dva: 2, dvije: 2, dve: 2, tri: 3, cetiri: 4, pet: 5,
};

/**
 * Stand-in used with the in-memory store, so local runs and tests never call the AI.
 * Reads "grah i dva hljeba" as base dishes with quantities; "ništa" means nothing
 * recognized, "greška" a failed call; an image always yields grah and two slices of bread.
 */
export function createFakeRecognizer(): Recognizer {
  return {
    async recognize(input, dishes) {
      if (!("text" in input)) {
        return {
          ok: true,
          items: [
            { dishId: "grah-sa-suhim-mesom", name: "Grah sa suhim mesom", unit: "tanjir", quantity: 1, estimate: null },
            { dishId: "hljeb", name: "Hljeb", unit: "kriška", quantity: 2, estimate: null },
          ],
        };
      }
      const text = normalizeDishName(input.text);
      if (text === "nista") return { ok: false, error: "empty" };
      if (text === "greska") return { ok: false, error: "api_error" };
      const items: RecognizedItem[] = [];
      for (const part of text.split(/\s+i\s+|\s*,\s*/).filter(Boolean)) {
        const words = part.split(" ");
        const quantity = NUMBER_WORDS[words[0]] ?? (Number(words[0]) > 0 ? Number(words[0]) : undefined);
        const rest = quantity === undefined ? part : words.slice(1).join(" ");
        // Bosnian plural/genitive forms ("hljeba", "kriške") share the stem with the base name.
        const match = searchDishes(dishes, rest)[0] ?? searchDishes(dishes, rest.slice(0, -1))[0];
        if (match) {
          items.push({ dishId: match.id, name: match.name, unit: match.unit, quantity: quantity ?? 1, estimate: null });
        } else {
          const name = rest.charAt(0).toUpperCase() + rest.slice(1);
          items.push({ dishId: null, name, unit: "komad", quantity: quantity ?? 1, estimate: { kcal: 300, protein: 4, carbs: 45, fat: 11 } });
        }
      }
      return items.length > 0 ? { ok: true, items } : { ok: false, error: "empty" };
    },
  };
}

/** Used when no AI access is configured: every attempt points the user to the manual list. */
export function createUnavailableRecognizer(): Recognizer {
  return { recognize: async () => ({ ok: false, error: "unavailable" }) };
}
