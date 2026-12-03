/**
 * Runs real meal recognition over local photos to check accuracy, speed and cost
 * before the add-meal screen is built on top of it.
 *
 *   npm run probe -- ~/Desktop/hrana            (every .jpg/.jpeg/.png/.webp in the folder)
 *   npm run probe -- "grah i dvije kriške hljeba" (a sentence)
 *
 * Needs ANTHROPIC_API_KEY in .env.local. Prints what was recognized, the time per
 * call and the token usage with an estimated cost.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { claudeRecognizerFromKey, type ImageMediaType, type RecognizeInput } from "@/ai/recognize";
import { SEED_DISHES } from "@/data/dishes";
import { toSuggestedItems } from "@/domain/suggestion";

// Claude Opus 5.5 list prices, USD per million tokens.
const INPUT_PER_MTOK = 4;
const OUTPUT_PER_MTOK = 20;

const MEDIA: Record<string, ImageMediaType> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

function loadEnvLocal() {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

async function main() {
  loadEnvLocal();
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY nije postavljen (.env.local).");
  const arg = process.argv[2];
  if (!arg) throw new Error("Daj folder sa slikama ili rečenicu.");

  const inputs: { label: string; input: RecognizeInput }[] = [];
  if (existsSync(arg) && statSync(arg).isDirectory()) {
    for (const f of readdirSync(arg).sort()) {
      const mediaType = MEDIA[extname(f).toLowerCase()];
      if (!mediaType) continue;
      const data = readFileSync(join(arg, f));
      if (data.length > 5 * 1024 * 1024) console.warn(`${f}: veća od 5 MB, smanji je prije probe.`);
      inputs.push({ label: f, input: { imageBase64: data.toString("base64"), mediaType } });
    }
  } else {
    inputs.push({ label: arg, input: { text: arg } });
  }

  const recognizer = claudeRecognizerFromKey(key);
  const times: number[] = [];
  let costTotal = 0;
  for (const { label, input } of inputs) {
    const start = performance.now();
    const result = await recognizer.recognize(input, SEED_DISHES);
    const ms = Math.round(performance.now() - start);
    times.push(ms);
    console.log(`\n== ${label} (${(ms / 1000).toFixed(1)} s)`);
    if (!result.ok) {
      console.log(`  greška: ${result.error}`);
      continue;
    }
    for (const item of toSuggestedItems(result.items, SEED_DISHES)) {
      const kcal = Math.round(item.perUnit.kcal * item.quantity);
      console.log(`  ${item.inBase ? "baza " : "AI   "} ${item.name}, ${item.quantity} × ${item.unit} = ${kcal} kcal`);
    }
    if (result.usage) {
      const cost = (result.usage.input_tokens * INPUT_PER_MTOK + result.usage.output_tokens * OUTPUT_PER_MTOK) / 1e6;
      costTotal += cost;
      console.log(`  tokeni: ${result.usage.input_tokens} ulaz, ${result.usage.output_tokens} izlaz ≈ $${cost.toFixed(4)}`);
    }
  }
  const sorted = [...times].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  console.log(`\nPoziva: ${times.length}, medijan ${(median / 1000).toFixed(1)} s, ukupno ≈ $${costTotal.toFixed(4)}, prosjek ≈ $${(costTotal / Math.max(1, times.length)).toFixed(4)} po obroku`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
