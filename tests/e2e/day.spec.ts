import { expect, test, type Page } from "@playwright/test";

// Every test here works on today, which the other spec files also write to,
// so each one starts by deleting today's meals.

async function openHome(page: Page) {
  await page.goto("/");
  if (page.url().endsWith("/pocetak")) {
    await page.getByLabel("Težina").fill("90");
    await page.getByLabel("Visina").fill("180");
    await page.getByLabel("Godine").fill("35");
    await page.getByText("Muško").click();
    await page.getByText("Umjereno aktivan").click();
    await page.getByRole("button", { name: "Nastavi" }).click();
    await page.waitForURL((url) => url.pathname === "/");
  }
}

const isHome = (url: URL) => url.pathname === "/";
const number = (text: string | null) => Number((text ?? "").replace("−", "-").replace(",", "."));
const kcal = async (page: Page, id: "kcal-uneseno" | "kcal-cilj" | "kcal-preostalo") => number(await page.getByTestId(id).textContent());
const mealLinks = (page: Page) => page.locator('a[href^="/obrok/"]');

async function deleteFirstMeal(page: Page) {
  await mealLinks(page).first().click();
  await page.getByRole("button", { name: "Obriši obrok" }).click();
  await page.getByRole("button", { name: "Da, obriši" }).click();
  await page.waitForURL(isHome);
}

async function emptyToday(page: Page) {
  await openHome(page);
  while ((await mealLinks(page).count()) > 0) await deleteFirstMeal(page);
}

/** Adds a meal from a sentence with the fake recognizer; returns the confirm screen's total kcal. */
async function addMeal(page: Page, sentence: string, quantity?: string): Promise<number> {
  await page.getByRole("button", { name: "Dodaj obrok" }).click();
  await page.waitForURL("**/dodaj**");
  await page.getByLabel("Šta si jeo?").fill(sentence);
  await page.getByRole("button", { name: "Prepoznaj" }).click();
  await expect(page.getByRole("button", { name: "Spremi obrok" })).toBeEnabled();
  if (quantity) await page.getByLabel("Količina").first().fill(quantity);
  const total = number(await page.getByTestId("ukupno-kcal").textContent());
  await page.getByRole("button", { name: "Spremi obrok" }).click();
  await page.waitForURL(isHome);
  return total;
}

test("after adding grah i dva hljeba the home screen lists the meal and the new total", async ({ page }) => {
  await emptyToday(page);
  const meal = await addMeal(page, "grah i dva hljeba");
  await expect(page.getByTestId("kcal-uneseno")).toHaveText(String(meal));
  const link = mealLinks(page).filter({ hasText: "Grah sa suhim mesom" }).filter({ hasText: "Hljeb, 2 kriška" });
  await expect(link).toHaveCount(1);
  await expect(link).toContainText(`${meal} kcal`);
});

test("an empty day shows 0 eaten and the whole goal as remaining", async ({ page }) => {
  await emptyToday(page);
  await expect(page.getByText("Još nema obroka za ovaj dan.")).toBeVisible();
  expect(await kcal(page, "kcal-uneseno")).toBe(0);
  const goal = await kcal(page, "kcal-cilj");
  expect(goal).toBeGreaterThan(0);
  expect(await kcal(page, "kcal-preostalo")).toBe(goal);
  await expect(page.getByText("Preostalo", { exact: true })).toBeVisible();
});

test("exceeding the goal shows a negative remainder marked as over", async ({ page }) => {
  await emptyToday(page);
  const goal = await kcal(page, "kcal-cilj");
  const meal = await addMeal(page, "grah", "10");
  expect(meal).toBeGreaterThan(goal);
  await expect(page.getByTestId("kcal-preostalo")).toHaveText(`−${meal - goal}`);
  await expect(page.getByText("Preko cilja")).toBeVisible();
  await expect(page.getByTestId("kcal-preostalo")).toHaveClass(/text-paprika-tamna/);
});

test("changing a saved meal's portion changes that day's total", async ({ page }) => {
  await emptyToday(page);
  const meal = await addMeal(page, "grah");
  await expect(page.getByTestId("kcal-uneseno")).toHaveText(String(meal));

  await mealLinks(page).first().click();
  await expect(page.getByRole("heading", { name: "Izmijeni obrok" })).toBeVisible();
  await expect(page.getByLabel("Količina")).toHaveValue("1");
  await page.getByRole("button", { name: "2", exact: true }).click();
  await page.getByRole("button", { name: "Spremi obrok" }).click();
  await page.waitForURL(isHome);
  await expect(page.getByTestId("kcal-uneseno")).toHaveText(String(meal * 2));
  await expect(mealLinks(page)).toHaveCount(1);
});

test("deleting a meal asks first, then removes it from the day", async ({ page }) => {
  await emptyToday(page);
  await addMeal(page, "grah");
  await mealLinks(page).first().click();
  await page.getByRole("button", { name: "Obriši obrok" }).click();
  await page.getByRole("button", { name: "Ne", exact: true }).click();
  await page.getByRole("button", { name: "Obriši obrok" }).click();
  await page.getByRole("button", { name: "Da, obriši" }).click();
  await page.waitForURL(isHome);
  await expect(mealLinks(page)).toHaveCount(0);
  await expect(page.getByTestId("kcal-uneseno")).toHaveText("0");
});

test("an invalid, malformed or future date in the URL leads to the home screen", async ({ page }) => {
  await openHome(page);
  for (const path of ["/dan/2026-02-30", "/dan/jucer", "/dan/2999-01-01"]) {
    await page.goto(path);
    expect(new URL(page.url()).pathname).toBe("/");
  }
});

test("an earlier day: arrows, the Danas shortcut and adding a meal for that day", async ({ page }) => {
  await openHome(page);
  await expect(page.getByRole("heading", { level: 1, name: "Danas" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sljedeći dan" })).toHaveCount(0);

  await page.getByRole("link", { name: "Prethodni dan" }).click();
  await page.waitForURL("**/dan/**");
  const yesterdayPath = new URL(page.url()).pathname;
  await expect(page.getByRole("heading", { level: 1, name: "Jučer" })).toBeVisible();

  await page.getByRole("button", { name: "Dodaj obrok" }).click();
  await page.waitForURL("**/dodaj?datum=**");
  await page.getByRole("link", { name: "← Nazad" }).click();
  await page.waitForURL(`**${yesterdayPath}`);

  await page.getByRole("link", { name: "Danas" }).click();
  await page.waitForURL(isHome);
});
