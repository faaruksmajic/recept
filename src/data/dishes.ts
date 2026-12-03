/**
 * The starting list of home-style Bosnian dishes and common foods, loaded
 * into an empty dish list on first use. The list grows when the user saves a
 * recognized dish that is not here (tufahija is deliberately left out as the
 * first such example).
 *
 * Values are estimates for a typical home portion: composition per 100 g
 * from public food tables (USDA FoodData Central, regional tables) or, for
 * cooked dishes, from a usual home recipe, scaled to `gramsPerUnit`. Every
 * dish names its basis in `source`. Ids are stable slugs; never change one,
 * because saved meals keep the id to offer the dish again.
 */
import type { Dish } from "@/store/types";

const USDA = "USDA FoodData Central";
const RECIPE = "USDA FDC + domaći recept, procjena";
const REGIONAL = "Regionalne tablice sastava hrane, procjena";
const LABEL = "Prosjek deklaracija proizvoda";

type Per100g = [kcal: number, protein: number, carbs: number, fat: number];

const round1 = (n: number) => Math.round(n * 10) / 10;

/** A dish whose values are given per 100 g and stored per one unit. */
function dish(
  id: string,
  name: string,
  altNames: string[],
  unit: string,
  gramsPerUnit: number,
  [kcal, protein, carbs, fat]: Per100g,
  source: string,
): Dish {
  const k = gramsPerUnit / 100;
  return {
    id,
    name,
    altNames,
    unit,
    gramsPerUnit,
    kcal: Math.round(kcal * k),
    protein: round1(protein * k),
    carbs: round1(carbs * k),
    fat: round1(fat * k),
    source,
  };
}

export const SEED_DISHES: readonly Dish[] = [
  // Glavna jela
  dish("grah-sa-suhim-mesom", "Grah sa suhim mesom", ["grah", "grah s mesom", "grah čorba", "pasulj"], "tanjir", 350, [120, 7, 12, 4.5], RECIPE),
  dish("posni-grah", "Posni grah", ["grah bez mesa", "grah na posno"], "tanjir", 350, [95, 6, 14, 1.8], RECIPE),
  dish("sarma", "Sarma", ["sarme", "sarma od kiselog kupusa"], "komad", 120, [140, 7, 8, 9], RECIPE),
  dish("japrak", "Japrak", ["japraci", "sarma u vinovom lišću"], "komad", 40, [160, 7, 10, 10], RECIPE),
  dish("punjene-paprike", "Punjene paprike", ["dolma", "dolme", "punjena paprika", "paprika dolma"], "komad", 250, [115, 6, 8, 6.5], RECIPE),
  dish("sogan-dolma", "Sogan dolma", ["sogan dolme", "punjeni luk"], "komad", 80, [145, 8, 9, 8.5], RECIPE),
  dish("musaka", "Musaka", ["musaka od krompira", "musaka s krompirom"], "tanjir", 300, [140, 7, 10, 8], RECIPE),
  dish("bosanski-lonac", "Bosanski lonac", ["bosanski ćup", "lonac"], "tanjir", 400, [85, 6, 6, 4], RECIPE),
  dish("begova-corba", "Begova čorba", ["begova"], "tanjir", 300, [70, 5, 5, 3.3], RECIPE),
  dish("pileca-supa", "Pileća supa", ["supa", "pileća čorba", "supa s rezancima"], "tanjir", 300, [35, 3, 3, 1.2], RECIPE),
  // Porcija ćevapa je 10 komada, bez somuna (somun se bilježi zasebno).
  dish("cevapi", "Ćevapi", ["ćevapčići", "ćevap", "porcija ćevapa"], "porcija", 200, [260, 17, 1, 21], RECIPE),
  dish("pljeskavica", "Pljeskavica", ["pljeskavica na žaru"], "komad", 180, [260, 17, 2, 20.5], RECIPE),
  dish("cufte", "Ćufte", ["ćufta", "ćufte u sosu"], "komad", 60, [190, 13, 6, 12.5], RECIPE),
  dish("gulas", "Gulaš", ["gulaš od junetine", "juneći gulaš"], "tanjir", 300, [110, 10, 5, 5.5], RECIPE),
  dish("djuvec", "Đuveč", ["đuveč s mesom"], "tanjir", 300, [90, 5, 9, 3.8], RECIPE),
  dish("kupus-s-mesom", "Kupus s mesom", ["kupus varivo", "podvarak"], "tanjir", 350, [80, 5, 5, 4.5], RECIPE),
  dish("mahune-s-mesom", "Mahune s mesom", ["mahune", "boranija"], "tanjir", 350, [75, 5, 6, 3.4], RECIPE),
  dish("pecena-piletina", "Pečena piletina", ["piletina", "pečeno pile", "pile iz rerne"], "porcija", 200, [220, 25, 0, 13], USDA),
  dish("pohovana-piletina", "Pohovana piletina", ["pohovani pileći file", "pohovano pile", "pileća šnicla"], "komad", 150, [240, 20, 12, 12.5], RECIPE),
  dish("pileci-rizoto", "Pileći rižoto", ["rižoto", "riža s piletinom"], "tanjir", 300, [140, 8, 18, 4], RECIPE),
  dish("spageti-bolonjez", "Špageti bolonjez", ["špageti", "bolonjez", "špagete bolonjez"], "tanjir", 350, [150, 7, 19, 5], RECIPE),
  dish("kacamak", "Kačamak", ["palenta", "pura"], "tanjir", 250, [110, 2.5, 16, 4], RECIPE),

  // Pite
  dish("burek", "Burek", ["pita s mesom", "pita sa mesom", "mesna pita"], "komad", 200, [280, 11, 22, 16.5], RECIPE),
  dish("sirnica", "Sirnica", ["pita sa sirom", "pita s sirom", "pita sirnica", "pita od sira"], "komad", 200, [270, 10, 22, 16], RECIPE),
  dish("zeljanica", "Zeljanica", ["pita sa zeljem", "pita s zeljem", "pita zeljanica", "pita sa špinatom", "pita od zelja"], "komad", 200, [230, 8, 21, 12.5], RECIPE),
  dish("krompirusa", "Krompiruša", ["pita s krompirom", "pita sa krompirom", "pita krompiruša"], "komad", 200, [220, 5, 27, 10.5], RECIPE),
  dish("tikvenica", "Tikvenica", ["pita s tikvom", "pita od tikve", "pita tikvenica"], "komad", 200, [200, 4.5, 24, 9.5], RECIPE),
  dish("pita-s-jabukama", "Pita s jabukama", ["pita od jabuka", "jabukovača"], "komad", 120, [260, 3, 38, 11], RECIPE),

  // Prilozi i salate
  dish("riza", "Riža", ["kuhana riža", "pirinač"], "porcija", 150, [130, 2.7, 28, 0.3], USDA),
  dish("krompir-pire", "Krompir pire", ["pire", "pire krompir", "pire od krompira"], "porcija", 200, [105, 2, 15, 4.2], RECIPE),
  dish("pomfrit", "Pomfrit", ["pomfri", "prženi krompir", "krompirići"], "porcija", 150, [310, 3.4, 41, 15], USDA),
  dish("kuhani-krompir", "Kuhani krompir", ["kuhan krompir", "krompir"], "porcija", 200, [87, 1.9, 20, 0.1], USDA),
  dish("peceni-krompir", "Pečeni krompir", ["krompir iz rerne", "krompir u rerni"], "porcija", 200, [150, 2.5, 22, 6], RECIPE),
  dish("tjestenina", "Tjestenina", ["makarone", "pasta", "kuhana tjestenina"], "porcija", 200, [155, 5.8, 30, 0.9], USDA),
  dish("salata-od-kupusa", "Salata od kupusa", ["kupus salata", "salata kupus"], "porcija", 150, [45, 1.2, 5.5, 2.2], RECIPE),
  dish("paradajz-salata", "Paradajz salata", ["salata od paradajza"], "porcija", 150, [50, 0.9, 4, 3.5], RECIPE),
  dish("sopska-salata", "Šopska salata", ["šopska"], "porcija", 200, [95, 4, 4, 7], RECIPE),
  dish("mijesana-salata", "Miješana salata", ["sezonska salata", "zelena salata"], "porcija", 150, [40, 1, 3.5, 2.5], RECIPE),

  // Hljeb i peciva
  dish("hljeb", "Hljeb", ["kruh", "bijeli hljeb", "kriška hljeba"], "kriška", 35, [265, 8.5, 50, 3], USDA),
  dish("crni-hljeb", "Crni hljeb", ["integralni hljeb", "raženi hljeb", "crni kruh"], "kriška", 35, [245, 9, 44, 3.3], USDA),
  dish("somun", "Somun", ["ramazanski somun"], "komad", 220, [270, 9, 54, 1.8], REGIONAL),
  dish("lepinja", "Lepinja", ["lepinje"], "komad", 100, [275, 9, 53, 2.8], REGIONAL),
  dish("pogaca", "Pogača", ["domaća pogača"], "kriška", 60, [290, 8.5, 50, 6], RECIPE),
  dish("kukuruzni-hljeb", "Kukuruzni hljeb", ["proja", "projara", "kukuruza"], "kriška", 80, [260, 6, 40, 8.5], RECIPE),
  dish("kifla", "Kifla", ["pecivo"], "komad", 60, [290, 9, 52, 5], USDA),
  dish("ustipci", "Uštipci", ["uštipak", "priganice", "mekike"], "komad", 40, [330, 7, 40, 16], RECIPE),

  // Mliječni proizvodi
  dish("kajmak", "Kajmak", ["mladi kajmak", "stari kajmak"], "kašika", 20, [420, 4, 2.5, 44], REGIONAL),
  dish("mladi-sir", "Mladi sir", ["svježi sir", "kravlji sir"], "100 g", 100, [100, 12, 3.5, 4.5], REGIONAL),
  dish("travnicki-sir", "Travnički sir", ["bijeli sir", "sir iz kace", "feta"], "100 g", 100, [270, 17, 1.5, 22], REGIONAL),
  dish("sir-trapist", "Sir trapist", ["trapist", "polutvrdi sir", "gauda"], "kriška", 20, [350, 25, 1, 27], USDA),
  dish("jogurt", "Jogurt", ["tečni jogurt"], "čaša", 250, [58, 3.3, 4.5, 2.8], LABEL),
  dish("kiselo-mlijeko", "Kiselo mlijeko", ["kiselo"], "čaša", 200, [60, 3.2, 4.5, 3.2], LABEL),
  dish("mlijeko", "Mlijeko", ["kravlje mlijeko", "čaša mlijeka"], "čaša", 250, [58, 3.2, 4.7, 2.8], USDA),
  dish("pavlaka", "Pavlaka", ["vrhnje", "kisela pavlaka"], "kašika", 20, [200, 2.5, 3.5, 20], LABEL),

  // Jaja
  dish("kuhano-jaje", "Kuhano jaje", ["jaje", "jaja", "tvrdo kuhano jaje"], "komad", 55, [150, 12.5, 1, 10.5], USDA),
  dish("jaje-na-oko", "Jaje na oko", ["jaja na oko", "prženo jaje"], "komad", 50, [195, 13.5, 0.8, 15.5], USDA),
  dish("kajgana", "Kajgana", ["umućena jaja"], "porcija", 120, [165, 11, 1.5, 12.8], USDA),

  // Meso, suhomesnato i riba
  dish("suho-meso", "Suho meso", ["suho goveđe meso", "goveđa pršuta"], "100 g", 100, [250, 38, 0.5, 10.5], REGIONAL),
  dish("sudzuka", "Sudžuka", ["sudžuk", "sudžukica"], "100 g", 100, [420, 20, 2, 37], REGIONAL),
  dish("pileci-file", "Pileći file", ["piletina file", "pileća prsa", "piletina na žaru"], "100 g", 100, [165, 31, 0, 3.6], USDA),
  dish("junetina", "Junetina", ["juneće meso", "govedina"], "100 g", 100, [210, 26, 0, 11.8], USDA),
  dish("hrenovka", "Hrenovka", ["hrenovke", "viršla"], "komad", 50, [270, 12, 3, 23.5], LABEL),
  dish("sunka", "Šunka", ["pileća šunka", "pureća šunka"], "kriška", 15, [110, 17, 2, 3.8], LABEL),
  dish("pastrmka", "Pastrmka", ["pastrva", "pečena pastrmka", "pastrmka na žaru"], "komad", 180, [170, 24, 0, 8], USDA),
  dish("tuna", "Tuna iz konzerve", ["tuna", "tunjevina"], "100 g", 100, [130, 26, 0, 3], USDA),

  // Voće i povrće
  dish("jabuka", "Jabuka", ["jabuke"], "komad", 180, [52, 0.3, 12, 0.2], USDA),
  dish("banana", "Banana", ["banane"], "komad", 120, [89, 1.1, 20, 0.3], USDA),
  dish("kruska", "Kruška", ["kruške"], "komad", 170, [57, 0.4, 13, 0.1], USDA),
  dish("sljive", "Šljive", ["šljiva"], "100 g", 100, [46, 0.7, 10, 0.3], USDA),
  dish("grozdje", "Grožđe", ["grozd"], "100 g", 100, [69, 0.7, 17.2, 0.2], USDA),
  dish("lubenica", "Lubenica", ["kriška lubenice"], "kriška", 300, [30, 0.6, 7.2, 0.2], USDA),
  dish("narandza", "Narandža", ["naranča", "pomorandža"], "komad", 180, [47, 0.9, 9.4, 0.1], USDA),
  dish("jagode", "Jagode", ["jagoda"], "šolja", 150, [32, 0.7, 6, 0.3], USDA),
  dish("breskva", "Breskva", ["breskve"], "komad", 150, [39, 0.9, 8.5, 0.3], USDA),
  dish("paradajz", "Paradajz", ["rajčica"], "komad", 120, [18, 0.9, 3.2, 0.2], USDA),
  dish("orasi", "Orasi", ["orah"], "porcija", 30, [654, 15, 14, 65], USDA),

  // Slatkiši
  dish("baklava", "Baklava", ["baklave"], "komad", 80, [430, 6, 50, 23], RECIPE),
  dish("hurmasice", "Hurmašice", ["hurmašica"], "komad", 50, [400, 4.5, 55, 18], RECIPE),
  dish("ruzice", "Ružice", ["ružica"], "komad", 60, [410, 6, 48, 21.5], RECIPE),
  dish("tulumbe", "Tulumbe", ["tulumba"], "komad", 30, [370, 3, 50, 17.5], RECIPE),
  dish("palacinke", "Palačinke", ["palačinka", "palačinka s pekmezom"], "komad", 80, [250, 6, 36, 9], RECIPE),
  dish("krempita", "Krempita", ["krempite"], "komad", 120, [250, 5, 30, 12], RECIPE),
  dish("sutlijas", "Sutlijaš", ["riža na mlijeku"], "šolja", 200, [130, 3.5, 21, 3.5], RECIPE),
  dish("cokolada", "Čokolada", ["mliječna čokolada"], "100 g", 100, [535, 7.5, 58, 30], USDA),
  dish("sladoled", "Sladoled", ["kugla sladoleda"], "komad", 60, [210, 3.5, 24, 11], USDA),

  // Pića
  {
    id: "bosanska-kafa",
    name: "Bosanska kafa",
    altNames: ["kafa", "kahva", "turska kafa", "domaća kafa", "fildžan kafe"],
    unit: "šolja",
    gramsPerUnit: 60,
    kcal: 2,
    protein: 0.1,
    carbs: 0.4,
    fat: 0,
    source: `${USDA}, bez šećera`,
  },
  dish("kafa-s-mlijekom", "Kafa s mlijekom", ["kafa sa mlijekom", "bijela kafa", "makijato", "kapućino"], "šolja", 200, [30, 1.6, 2.5, 1.5], RECIPE),
  {
    id: "caj",
    name: "Čaj",
    altNames: ["čaj bez šećera", "nana", "kamilica"],
    unit: "šolja",
    gramsPerUnit: 250,
    kcal: 2,
    protein: 0,
    carbs: 0.5,
    fat: 0,
    source: `${USDA}, bez šećera`,
  },
  dish("sok", "Sok", ["voćni sok", "sok od narandže", "cijeđeni sok"], "čaša", 250, [45, 0.5, 10.4, 0.1], USDA),
  dish("coca-cola", "Coca-Cola", ["koka kola", "kola", "gazirani sok"], "čaša", 250, [42, 0, 10.6, 0], LABEL),
  // Alkohol daje 7 kcal po gramu, pa kcal ovih pića nisu zbir proteina, ugljikohidrata i masti.
  dish("pivo", "Pivo", ["točeno pivo", "flaša piva"], "čaša", 500, [43, 0.5, 3.6, 0], USDA),
  dish("vino", "Vino", ["crno vino", "bijelo vino"], "čaša", 150, [83, 0.1, 2.7, 0], USDA),
  dish("rakija", "Rakija", ["šljivovica", "loza", "lozovača", "viljamovka"], "čaša", 50, [222, 0, 0, 0], `${USDA}, 40% alkohola`),

  // Namazi, dodaci i grickalice
  dish("med", "Med", ["kašika meda"], "kašika", 21, [304, 0.3, 82, 0], USDA),
  dish("ajvar", "Ajvar", ["domaći ajvar"], "kašika", 20, [80, 1.5, 8, 4.5], LABEL),
  dish("pekmez", "Pekmez", ["džem", "marmelada", "pekmez od šljiva"], "kašika", 20, [250, 0.4, 62, 0.1], USDA),
  dish("maslac", "Maslac", ["puter", "buter"], "kašika", 10, [717, 0.9, 0.1, 81], USDA),
  dish("ulje", "Ulje", ["kašika ulja", "suncokretovo ulje", "maslinovo ulje"], "kašika", 13, [884, 0, 0, 100], USDA),
  dish("secer", "Šećer", ["kašika šećera"], "kašika", 12, [400, 0, 100, 0], USDA),
  dish("cokoladni-namaz", "Čokoladni namaz", ["nutella", "eurokrem", "krem"], "kašika", 20, [540, 6, 57, 31], LABEL),
  dish("zobene-pahuljice", "Zobene pahuljice", ["ovsene pahuljice", "zob"], "porcija", 50, [380, 13, 60, 7], USDA),
  dish("pizza", "Pizza", ["pica", "parče pice"], "kriška", 120, [260, 11, 31, 10], USDA),
  dish("sendvic", "Sendvič", ["sendvič sa šunkom i sirom"], "komad", 200, [250, 12, 28, 10], RECIPE),
  dish("cips", "Čips", ["čips od krompira"], "porcija", 50, [536, 7, 53, 34], USDA),
  dish("smoki", "Smoki", ["flips"], "porcija", 50, [510, 12, 51, 29], LABEL),
];

/** Drinks with alcohol: their kcal include 7 kcal per gram of alcohol on top of protein, carbs and fat. */
export const ALCOHOLIC_DISH_IDS: ReadonlySet<string> = new Set(["pivo", "vino", "rakija"]);
