import { z } from "zod";

/** Values for ONE unit of a dish the AI could not find in the base. */
export const EstimateSchema = z.object({
  kcal: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
});

export const RecognizedItemSchema = z.object({
  /** Id from the dish list in the prompt, or null when the dish is not in the list. */
  dishId: z.string().nullable(),
  /** Bosnian name of what is on the plate. */
  name: z.string(),
  /** The dish's own unit from the list, or the AI's unit for an unlisted dish. */
  unit: z.string(),
  /** How many units, e.g. 0.5, 1, 2. */
  quantity: z.number(),
  /** Only for unlisted dishes: the AI's estimate for one unit. Null for listed dishes. */
  estimate: EstimateSchema.nullable(),
});

export const RecognitionSchema = z.object({ items: z.array(RecognizedItemSchema) });

export type RecognizedItem = z.infer<typeof RecognizedItemSchema>;
