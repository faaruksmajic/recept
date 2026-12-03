import type { Dish } from "@/store/types";

/** The dish list the model must match against, one line per dish. */
export function dishCatalog(dishes: readonly Dish[]): string {
  return dishes
    .map((d) => {
      const alt = d.altNames.length > 0 ? ` (također: ${d.altNames.join(", ")})` : "";
      return `${d.id} | ${d.name}${alt} | jedinica: ${d.unit} = ${d.gramsPerUnit} g`;
    })
    .join("\n");
}

export function systemPrompt(dishes: readonly Dish[]): string {
  return `Ti prepoznaješ obroke domaće bosanske kuhinje sa slike ili iz kratkog opisa na bosanskom, hrvatskom ili srpskom jeziku.

Za svaku posebnu stavku obroka (npr. grah, hljeb, salata) vrati jednu stavku:
- Ako stavka odgovara jelu s liste ispod, vrati njegov id u "dishId", naziv tog jela u "name", njegovu jedinicu u "unit" i koliko tih jedinica je na tanjiru u "quantity" (npr. 0.5, 1, 1.5, 2). Tada je "estimate" null. Ne izmišljaj id koji nije na listi.
- Ako jela nema na listi, "dishId" je null, "name" je kratak bosanski naziv, "unit" je prirodna jedinica (komad, tanjir, porcija, kriška, kašika, šolja, čaša), "quantity" je broj jedinica, a "estimate" je tvoja procjena kcal, proteina, ugljikohidrata i masti u gramima za JEDNU jedinicu tipične domaće porcije.
- Količinu procijeni iz veličine tanjira i porcije na slici, ili iz opisa ("pola", "dva", "veliki tanjir"). Bez naznake uzmi 1.
- Piće i prilozi su posebne stavke. Ne dupliraj istu stavku.
- Ako na slici ili u opisu nema hrane ni pića, vrati praznu listu.

Lista jela (id | naziv | jedinica):
${dishCatalog(dishes)}`;
}
