import Link from "next/link";
import { formatKcal, formatQuantity, MEAL_TYPE_LABELS } from "@/domain/confirm";
import { localTimeOf } from "@/domain/day";
import { itemsTotal, MEAL_TYPES, type Meal } from "@/domain/meal";

/** The day's meals under Doručak, Ručak, Večera and Užina; a tap opens a meal to change or delete it. */
export function MealList({ meals }: { meals: Meal[] }) {
  if (meals.length === 0) {
    return <p className="rounded-2xl border border-dashed border-siva/30 px-4 py-5 text-center text-base text-siva">Još nema obroka za ovaj dan.</p>;
  }

  return (
    <div className="space-y-5">
      {MEAL_TYPES.map((type) => {
        const ofType = meals.filter((m) => m.type === type);
        if (ofType.length === 0) return null;
        return (
          <section key={type} aria-label={MEAL_TYPE_LABELS[type]}>
            <h2 className="mb-2 text-base font-semibold text-tinta">{MEAL_TYPE_LABELS[type]}</h2>
            <ul className="space-y-2">
              {ofType.map((meal) => (
                <li key={meal.id}>
                  <Link
                    href={`/obrok/${meal.id}`}
                    className="block rounded-2xl bg-karton px-4 py-3.5 transition-colors active:bg-siva/20"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm text-siva tabular-nums">{localTimeOf(meal.eatenAt)}</span>
                      <span className="text-base font-semibold text-tinta tabular-nums">{formatKcal(itemsTotal(meal.items).kcal)} kcal</span>
                    </div>
                    <ul className="mt-1 space-y-0.5">
                      {meal.items.map((item, i) => (
                        <li key={i} className="text-base text-tinta">
                          {item.name}
                          <span className="text-siva">
                            , {formatQuantity(item.quantity)} {item.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
