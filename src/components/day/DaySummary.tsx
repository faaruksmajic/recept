import { formatGrams, formatKcal } from "@/domain/confirm";
import type { MacroKey, Macros } from "@/domain/meal";

/** A real minus sign, so a negative remainder reads clearly. */
const signed = (text: string) => text.replace("-", "−");

const MACROS: { key: Exclude<MacroKey, "kcal">; label: string }[] = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Ugljikohidrati" },
  { key: "fat", label: "Masti" },
];

function Bar({ eaten, goal }: { eaten: number; goal: number }) {
  const over = eaten > goal;
  const width = goal > 0 ? Math.min(100, (eaten / goal) * 100) : eaten > 0 ? 100 : 0;
  return (
    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-papir" aria-hidden>
      <div className={`h-full rounded-full ${over ? "bg-paprika" : "bg-maslina"}`} style={{ width: `${width}%` }} />
    </div>
  );
}

/** Calories eaten, the day's goal and what is left, plus protein, carbs and fat against the goal. */
export function DaySummary({ eaten, goal, left }: { eaten: Macros; goal: Macros | null; left: Macros | null }) {
  const over = left !== null && left.kcal < 0;

  return (
    <section aria-label="Stanje dana" className="rounded-2xl bg-karton p-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-siva">Uneseno</p>
          <p className="text-5xl font-semibold leading-none tracking-tight text-tinta tabular-nums">
            <span data-testid="kcal-uneseno">{formatKcal(eaten.kcal)}</span>
          </p>
          <p className="mt-1.5 text-sm text-siva">
            {goal ? (
              <>
                od <span data-testid="kcal-cilj">{formatKcal(goal.kcal)}</span> kcal
              </>
            ) : (
              "kcal"
            )}
          </p>
        </div>
        {left && (
          <div className="text-right" data-over={over || undefined}>
            <p className={`text-sm ${over ? "font-semibold text-paprika-tamna" : "text-siva"}`}>{over ? "Preko cilja" : "Preostalo"}</p>
            <p
              data-testid="kcal-preostalo"
              className={`text-3xl font-semibold leading-none tabular-nums ${over ? "text-paprika-tamna" : "text-maslina"}`}
            >
              {signed(formatKcal(left.kcal))}
            </p>
            <p className="mt-1.5 text-sm text-siva">kcal</p>
          </div>
        )}
      </div>
      {goal && (
        <div className="mt-4">
          <Bar eaten={eaten.kcal} goal={goal.kcal} />
        </div>
      )}
      {!goal && <p className="mt-3 text-sm text-siva">Za ovaj dan još nije bilo cilja.</p>}

      <ul className="mt-5 space-y-3.5">
        {MACROS.map(({ key, label }) => {
          const overMacro = goal !== null && eaten[key] > goal[key];
          return (
            <li key={key}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-tinta">{label}</span>
                <span className={`tabular-nums ${overMacro ? "font-semibold text-paprika-tamna" : "text-siva"}`}>
                  <span className="text-tinta">{formatGrams(eaten[key])}</span>
                  {goal ? ` / ${formatGrams(goal[key])} g` : " g"}
                </span>
              </div>
              {goal && <Bar eaten={eaten[key]} goal={goal[key]} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
