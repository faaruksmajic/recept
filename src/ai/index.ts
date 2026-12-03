import { env } from "@/env";
import { claudeRecognizerFromKey, createFakeRecognizer, type Recognizer } from "./recognize";

let cached: Recognizer | undefined;

/** The in-memory store means local development or tests, which never call the AI. */
export function getRecognizer(): Recognizer {
  if (cached) return cached;
  const e = env();
  if (e.store === "memory" || !e.ANTHROPIC_API_KEY) cached = createFakeRecognizer();
  else cached = claudeRecognizerFromKey(e.ANTHROPIC_API_KEY);
  return cached;
}
