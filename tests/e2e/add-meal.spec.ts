import { expect, test, type Page } from "@playwright/test";

/** The home screen needs a profile first; the in-memory store keeps it for the rest of the run. */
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

test("offline on the home screen, Dodaj obrok shows the no-internet message and stays", async ({ page, context }) => {
  await openHome(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Dodaj obrok" }).click();
  await expect(page.getByText("Nema interneta, obrok unesi kasnije")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");
  await context.setOffline(false);
});

test("nothing recognized leads to the dish list with search", async ({ page }) => {
  await page.goto("/dodaj");
  await page.getByLabel("Šta si jeo?").fill("ništa");
  await page.getByRole("button", { name: "Prepoznaj" }).click();
  await expect(page.getByText("Nisam prepoznao nijedno jelo.")).toBeVisible();
  await page.getByLabel("Pretraži jela").fill("cevapi");
  await page.getByRole("button", { name: /Ćevapi/ }).click();
  await expect(page.getByRole("button", { name: "Spremi obrok" })).toBeEnabled();
});

test("a sentence is recognized, confirmed and saved as one meal with two items", async ({ page }) => {
  await openHome(page);
  await page.getByRole("button", { name: "Dodaj obrok" }).click();
  await page.waitForURL("**/dodaj");
  await page.getByLabel("Šta si jeo?").fill("grah i dva hljeba");
  await page.getByRole("button", { name: "Prepoznaj" }).click();

  await expect(page.getByRole("heading", { name: "Grah sa suhim mesom" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hljeb" })).toBeVisible();

  const saveRequest = page.waitForRequest((r) => r.method() === "POST" && (r.postData() ?? "").includes("saveToBase"));
  await page.getByRole("button", { name: "Spremi obrok" }).click();
  const body = (await saveRequest).postData() ?? "";
  expect(body).toContain("grah-sa-suhim-mesom");
  expect(body).toContain("hljeb");
  await page.waitForURL((url) => url.pathname === "/");
});
