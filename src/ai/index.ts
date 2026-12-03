import { env } from "@/env";
import { claudeRecognizerFromKey, createFakeRecognizer, createUnavailableRecognizer, type Recognizer } from "./recognize";

let cached: Recognizer | undefined;

/**
 * The in-memory store means local development or tests, which never call the AI.
 * Without an API key recognition is unavailable and the app falls back to the manual list.
 */
export function getRecognizer(): Recognizer {
  if (cached) return cached;
  const e = env();
  if (e.store === "memory") cached = createFakeRecognizer();
  else if (e.ANTHROPIC_API_KEY) cached = claudeRecognizerFromKey(e.ANTHROPIC_API_KEY);
  else cached = createUnavailableRecognizer();
  return cached;
}
